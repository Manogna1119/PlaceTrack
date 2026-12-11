const Profile = require("../models/Profile");

async function getProfile(req, res) {
  const profile = await Profile.findOne({
    singletonKey: "single-student-profile",
  });

  res.status(200).json({
    success: true,
    data: profile,
  });
}

async function upsertProfile(req, res) {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    const error = new Error("Request body must be a JSON object");
    error.statusCode = 400;
    throw error;
  }

  const allowedFields = [
    "studentName",
    "academicBranch",
    "cgpa",
    "activeBacklogs",
    "graduationYear",
  ];
  const updates = Object.fromEntries(
    allowedFields
      .filter((field) =>
        Object.prototype.hasOwnProperty.call(req.body, field)
      )
      .map((field) => [field, req.body[field]])
  );

  if (Object.keys(updates).length === 0) {
    const error = new Error("At least one supported profile field is required");
    error.statusCode = 400;
    throw error;
  }

  const profile = await Profile.findOneAndUpdate(
    { singletonKey: "single-student-profile" },
    updates,
    {
      returnDocument: "after",
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  res.status(200).json({
    success: true,
    message: "Student profile saved successfully",
    data: profile,
  });
}

module.exports = {
  getProfile,
  upsertProfile,
};
