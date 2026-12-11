const mongoose = require("mongoose");
const Drive = require("../models/Drive");
const Profile = require("../models/Profile");
const { calculateEligibility } = require("../utils/eligibility");
const {
  getDeadlineFilter,
  getDeadlineStatus,
} = require("../utils/driveStatus");
const { normalizeRegistrationDeadline } = require("../utils/date");

const DRIVE_FIELDS = [
  "companyName",
  "jobRole",
  "ctc",
  "jobLocation",
  "employmentType",
  "minimumCgpa",
  "eligibleBranches",
  "maxActiveBacklogs",
  "registrationDeadline",
  "driveDate",
  "registrationLink",
  "jobDescription",
  "applicationStatus",
  "selectionRounds",
  "additionalNotes",
];

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function conflict(message) {
  const error = new Error(message);
  error.statusCode = 409;
  return error;
}

function requireObjectBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw badRequest("Request body must be a JSON object");
  }
  return body;
}

function assertExpectedRevision(body, drive) {
  if (body.__v === undefined) {
    return;
  }
  if (!Number.isInteger(body.__v) || body.__v < 0) {
    throw badRequest("Drive revision must be a non-negative integer");
  }
  if (body.__v !== drive.__v) {
    throw conflict("This drive changed while you were editing it. Reload and retry.");
  }
}

async function saveDrive(drive) {
  try {
    await drive.save();
  } catch (error) {
    if (error?.name === "VersionError") {
      throw conflict("This drive changed while you were editing it. Reload and retry.");
    }
    throw error;
  }
}

function reconcileApplicationStatus(status, previousResults, currentResults) {
  if (["Selected", "Withdrawn"].includes(status)) {
    return status;
  }

  const hasFailedRound = currentResults.includes("Failed");
  const hadFailedRound = previousResults.includes("Failed");
  const hasClearedRound = currentResults.includes("Cleared");
  const hadClearedRound = previousResults.includes("Cleared");

  if (hasFailedRound) {
    return "Rejected";
  }
  if (hadFailedRound && status === "Rejected") {
    return hasClearedRound ? "In Progress" : "Registered";
  }
  if (hasClearedRound && status !== "Rejected") {
    return "In Progress";
  }
  if (hadClearedRound && status === "In Progress") {
    return "Registered";
  }
  return status;
}

function pickDriveFields(body) {
  const fields = Object.fromEntries(
    DRIVE_FIELDS.filter((field) =>
      Object.prototype.hasOwnProperty.call(body, field)
    ).map((field) => [field, body[field]])
  );

  if (Object.prototype.hasOwnProperty.call(fields, "registrationDeadline")) {
    fields.registrationDeadline = normalizeRegistrationDeadline(
      fields.registrationDeadline
    );
  }
  return fields;
}

function enrichDrive(drive, profile, now = new Date()) {
  const driveObject = drive.toObject();
  return {
    ...driveObject,
    eligibility: calculateEligibility(profile, driveObject),
    deadlineStatus: getDeadlineStatus(driveObject.registrationDeadline, now),
  };
}

function getFilterValue(query, name, allowedValues) {
  const value = query[name];
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "string" || !allowedValues.includes(value)) {
    throw badRequest(`Invalid ${name} filter`);
  }
  return value;
}

async function getDrives(req, res) {
  const eligibility = getFilterValue(req.query, "eligibility", [
    "eligible",
    "ineligible",
    "profile-incomplete",
  ]);
  const status = getFilterValue(
    req.query,
    "status",
    Drive.schema.path("applicationStatus").enumValues
  );
  const deadlineStatus = getFilterValue(req.query, "deadlineStatus", [
    "Open",
    "Closing Soon",
    "Closed",
  ]);
  const sort = getFilterValue(req.query, "sort", [
    "deadline",
    "ctc",
    "recent",
  ]);
  const search = req.query.search;
  if (
    search !== undefined &&
    (typeof search !== "string" || search.length > 200)
  ) {
    throw badRequest("Search must be a string of 200 characters or fewer");
  }

  const filter = {};

  if (search) {
    const escapedSearch = search
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const searchPattern = new RegExp(escapedSearch, "i");
    filter.$or = [
      { companyName: searchPattern },
      { jobRole: searchPattern },
    ];
  }

  const now = new Date();
  if (status) {
    filter.applicationStatus = status;
  }

  if (deadlineStatus) {
    filter.registrationDeadline = getDeadlineFilter(deadlineStatus, now);
  }

  let sortOption = { createdAt: -1 };
  if (sort === "deadline") {
    sortOption = { registrationDeadline: 1 };
  } else if (sort === "ctc") {
    sortOption = { ctc: -1 };
  } else if (sort === "recent") {
    sortOption = { createdAt: -1 };
  }

  const profile = await Profile.findOne({
    singletonKey: "single-student-profile",
  });
  let drives = await Drive.find(filter).sort(sortOption);

  let enriched = drives.map((drive) => enrichDrive(drive, profile, now));

  if (eligibility === "eligible") {
    enriched = enriched.filter((drive) => drive.eligibility.eligible);
  } else if (eligibility === "ineligible") {
    enriched = enriched.filter(
      (drive) => drive.eligibility.complete && !drive.eligibility.eligible
    );
  } else if (eligibility === "profile-incomplete") {
    enriched = enriched.filter((drive) => !drive.eligibility.complete);
  }

  if (sort === "deadline") {
    enriched.sort((first, second) => {
      const firstClosed = first.deadlineStatus === "Closed";
      const secondClosed = second.deadlineStatus === "Closed";
      if (firstClosed !== secondClosed) {
        return firstClosed ? 1 : -1;
      }
      return (
        new Date(first.registrationDeadline).getTime() -
        new Date(second.registrationDeadline).getTime()
      );
    });
  }

  res.status(200).json({
    success: true,
    count: enriched.length,
    data: enriched,
  });
}

async function getDriveById(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    const error = new Error("Invalid drive ID");
    error.statusCode = 400;
    throw error;
  }

  const drive = await Drive.findById(req.params.id);
  if (!drive) {
    const error = new Error("Drive not found");
    error.statusCode = 404;
    throw error;
  }

  const profile = await Profile.findOne({
    singletonKey: "single-student-profile",
  });

  res.status(200).json({
    success: true,
    data: enrichDrive(drive, profile),
  });
}

async function createDrive(req, res) {
  const drive = await Drive.create(pickDriveFields(requireObjectBody(req.body)));

  res.status(201).json({
    success: true,
    message: "Placement drive created successfully",
    data: drive,
  });
}

async function updateDrive(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    const error = new Error("Invalid drive ID");
    error.statusCode = 400;
    throw error;
  }

  const drive = await Drive.findById(req.params.id);
  if (!drive) {
    const error = new Error("Drive not found");
    error.statusCode = 404;
    throw error;
  }

  const updates = pickDriveFields(requireObjectBody(req.body));
  if (Object.keys(updates).length === 0) {
    throw badRequest("At least one supported drive field is required");
  }
  assertExpectedRevision(req.body, drive);
  const previousResults = drive.selectionRounds.map((round) => round.result);
  drive.set(updates);
  if (
    Object.prototype.hasOwnProperty.call(updates, "applicationStatus") ||
    Object.prototype.hasOwnProperty.call(updates, "selectionRounds")
  ) {
    drive.applicationStatus = reconcileApplicationStatus(
      drive.applicationStatus,
      previousResults,
      drive.selectionRounds.map((round) => round.result)
    );
  }
  await saveDrive(drive);

  res.status(200).json({
    success: true,
    message: "Placement drive updated successfully",
    data: drive,
  });
}

async function deleteDrive(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    const error = new Error("Invalid drive ID");
    error.statusCode = 400;
    throw error;
  }

  const drive = await Drive.findByIdAndDelete(req.params.id);
  if (!drive) {
    const error = new Error("Drive not found");
    error.statusCode = 404;
    throw error;
  }

  res.status(200).json({
    success: true,
    message: "Placement drive deleted successfully",
  });
}

async function updateSelectionRound(req, res) {
  if (
    !mongoose.isValidObjectId(req.params.id) ||
    !mongoose.isValidObjectId(req.params.roundId)
  ) {
    const error = new Error("Invalid drive or round ID");
    error.statusCode = 400;
    throw error;
  }

  const body = requireObjectBody(req.body);
  const { name, scheduledDate, notes, result } = body;
  if (
    !["name", "scheduledDate", "notes", "result"].some((field) =>
      Object.prototype.hasOwnProperty.call(body, field)
    )
  ) {
    throw badRequest("At least one selection round field is required");
  }
  const allowedResults = ["Pending", "Cleared", "Failed", "Skipped"];

  if (result !== undefined && !allowedResults.includes(result)) {
    const error = new Error(
      "Round result must be Pending, Cleared, Failed or Skipped"
    );
    error.statusCode = 400;
    throw error;
  }

  const drive = await Drive.findById(req.params.id);
  if (!drive) {
    const error = new Error("Drive not found");
    error.statusCode = 404;
    throw error;
  }
  assertExpectedRevision(body, drive);

  const round = drive.selectionRounds.id(req.params.roundId);
  if (!round) {
    const error = new Error("Selection round not found");
    error.statusCode = 404;
    throw error;
  }

  const previousResults = drive.selectionRounds.map(
    (selectionRound) => selectionRound.result
  );

  if (name !== undefined) round.name = name;
  if (scheduledDate !== undefined) round.scheduledDate = scheduledDate;
  if (notes !== undefined) round.notes = notes;
  if (result !== undefined) round.result = result;

  drive.applicationStatus = reconcileApplicationStatus(
    drive.applicationStatus,
    previousResults,
    drive.selectionRounds.map((selectionRound) => selectionRound.result)
  );

  await saveDrive(drive);

  res.status(200).json({
    success: true,
    message: "Selection round updated successfully",
    data: drive,
  });
}

module.exports = {
  getDrives,
  getDriveById,
  createDrive,
  updateDrive,
  deleteDrive,
  updateSelectionRound,
};
