const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../app");
const Drive = require("../models/Drive");
const Profile = require("../models/Profile");

function futureDate(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function validDrive(overrides = {}) {
  return {
    companyName: "Frigga Cloud",
    jobRole: "Software Developer Intern",
    ctc: 6,
    jobLocation: "Bengaluru",
    employmentType: "Full-time",
    minimumCgpa: 7,
    eligibleBranches: ["CSE", "IT"],
    maxActiveBacklogs: 1,
    registrationDeadline: futureDate(10),
    driveDate: futureDate(30),
    registrationLink: "https://example.com/apply",
    jobDescription: "Build and test MERN applications.",
    applicationStatus: "Not Registered",
    selectionRounds: [
      { name: "Aptitude test", result: "Pending" },
      { name: "Technical interview", result: "Pending" },
    ],
    additionalNotes: "",
    ...overrides,
  };
}

beforeEach(async () => {
  await Promise.all([Drive.deleteMany({}), Profile.deleteMany({})]);
});

describe("Drive API", () => {
  test("creates a valid drive", async () => {
    const response = await request(app).post("/api/drives").send(validDrive());

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.companyName).toBe("Frigga Cloud");
  });

  test("rejects invalid drive input", async () => {
    const response = await request(app)
      .post("/api/drives")
      .send({ companyName: "Incomplete" });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  test("accepts HTTP and HTTPS registration links and rejects other schemes", async () => {
    for (const registrationLink of [
      "http://careers.example.com/apply",
      "https://careers.example.com/apply",
    ]) {
      const response = await request(app)
        .post("/api/drives")
        .send(validDrive({ registrationLink }));

      expect(response.status).toBe(201);
      expect(response.body.data.registrationLink).toBe(registrationLink);
    }

    const invalidResponse = await request(app)
      .post("/api/drives")
      .send(validDrive({ registrationLink: "javascript:alert(1)" }));

    expect(invalidResponse.status).toBe(400);
    expect(invalidResponse.body.message).toMatch(/HTTP or HTTPS URL/);
  });

  test("normalizes date-only registration deadlines to the end of the IST day", async () => {
    const response = await request(app)
      .post("/api/drives")
      .send(
        validDrive({
          registrationDeadline: "2027-01-15",
          driveDate: "2027-01-20T09:00:00.000+05:30",
        })
      );

    expect(response.status).toBe(201);
    expect(response.body.data.registrationDeadline).toBe(
      "2027-01-15T18:29:59.999Z"
    );
    expect(response.body.data.driveDate).toBe("2027-01-20T03:30:00.000Z");
    const savedDrive = await Drive.findById(response.body.data._id);
    expect(savedDrive.registrationDeadline.toISOString()).toBe(
      "2027-01-15T18:29:59.999Z"
    );
  });

  test("rejects a drive date before its registration deadline through the API", async () => {
    const deadline = "2027-01-20T12:00:00.000Z";
    const response = await request(app)
      .post("/api/drives")
      .send(
        validDrive({
          registrationDeadline: deadline,
          driveDate: "2027-01-20T11:59:59.999Z",
        })
      );

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(await Drive.countDocuments()).toBe(0);
  });

  test("retrieves, searches, filters and sorts drives", async () => {
    await Drive.create([
      validDrive({ companyName: "Alpha Systems", ctc: 8 }),
      validDrive({
        companyName: "Beta Labs",
        jobRole: "Frontend Engineer",
        ctc: 12,
        applicationStatus: "Registered",
      }),
    ]);
    await Profile.create({
      studentName: "Test Student",
      academicBranch: "CSE",
      cgpa: 8.5,
      activeBacklogs: 0,
      graduationYear: 2027,
    });

    const searchResponse = await request(app)
      .get("/api/drives")
      .query({ search: "Beta", eligibility: "eligible", sort: "ctc" });

    expect(searchResponse.status).toBe(200);
    expect(searchResponse.body.count).toBe(1);
    expect(searchResponse.body.data[0].companyName).toBe("Beta Labs");

    const statusResponse = await request(app)
      .get("/api/drives")
      .query({ status: "Registered" });
    expect(statusResponse.status).toBe(200);
    expect(statusResponse.body.count).toBe(1);
  });

  test("filters drives consistently by registration deadline status", async () => {
    const now = Date.now();
    await Drive.create([
      validDrive({
        companyName: "Closed Drive",
        registrationDeadline: new Date(now - 60 * 1000),
      }),
      validDrive({
        companyName: "Closing Soon Drive",
        registrationDeadline: new Date(now + 24 * 60 * 60 * 1000),
      }),
      validDrive({
        companyName: "Open Drive",
        registrationDeadline: new Date(now + 4 * 24 * 60 * 60 * 1000),
      }),
    ]);

    for (const [deadlineStatus, expectedCompany] of [
      ["Closed", "Closed Drive"],
      ["Closing Soon", "Closing Soon Drive"],
      ["Open", "Open Drive"],
    ]) {
      const response = await request(app)
        .get("/api/drives")
        .query({ deadlineStatus });

      expect(response.status).toBe(200);
      expect(response.body.data.map((drive) => drive.companyName)).toEqual([
        expectedCompany,
      ]);
      expect(response.body.data[0].deadlineStatus).toBe(deadlineStatus);
    }
  });

  test("sorts active deadlines before expired drives and keeps deadline filters consistent", async () => {
    const now = Date.now();
    await Drive.create([
      validDrive({
        companyName: "Expired Drive",
        registrationDeadline: new Date(now - 60 * 1000),
      }),
      validDrive({
        companyName: "Open Drive",
        registrationDeadline: new Date(now + 4 * 24 * 60 * 60 * 1000),
      }),
      validDrive({
        companyName: "Closing Soon Drive",
        registrationDeadline: new Date(now + 24 * 60 * 60 * 1000),
      }),
    ]);

    const sortedResponse = await request(app)
      .get("/api/drives")
      .query({ sort: "deadline" });
    expect(sortedResponse.status).toBe(200);
    expect(sortedResponse.body.data.map((drive) => drive.companyName)).toEqual([
      "Closing Soon Drive",
      "Open Drive",
      "Expired Drive",
    ]);

    const closedResponse = await request(app)
      .get("/api/drives")
      .query({ sort: "deadline", deadlineStatus: "Closed" });
    expect(closedResponse.status).toBe(200);
    expect(closedResponse.body.data.map((drive) => drive.companyName)).toEqual([
      "Expired Drive",
    ]);
    expect(closedResponse.body.data[0].deadlineStatus).toBe("Closed");
  });

  test("retrieves a drive by ID", async () => {
    const drive = await Drive.create(validDrive());

    const response = await request(app).get(`/api/drives/${drive._id}`);

    expect(response.status).toBe(200);
    expect(response.body.data._id).toBe(String(drive._id));
  });

  test("updates and deletes a drive", async () => {
    const drive = await Drive.create(validDrive());

    const updateResponse = await request(app)
      .put(`/api/drives/${drive._id}`)
      .send({ ctc: 9, applicationStatus: "Registered" });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data.ctc).toBe(9);
    expect(updateResponse.body.data.applicationStatus).toBe("Registered");

    const deleteResponse = await request(app).delete(
      `/api/drives/${drive._id}`
    );
    expect(deleteResponse.status).toBe(200);
    expect(await Drive.findById(drive._id)).toBeNull();
  });

  test("returns 409 for stale updates and protects newer round data", async () => {
    const drive = await Drive.create(validDrive());
    const staleRevision = drive.__v;
    const staleRounds = drive.selectionRounds.map((round) => round.toObject());

    const roundResponse = await request(app)
      .patch(`/api/drives/${drive._id}/rounds/${drive.selectionRounds[0]._id}`)
      .send({ __v: staleRevision, result: "Cleared" });

    expect(roundResponse.status).toBe(200);
    expect(roundResponse.body.data.__v).toBeGreaterThan(staleRevision);

    const staleEditResponse = await request(app)
      .put(`/api/drives/${drive._id}`)
      .send({
        __v: staleRevision,
        companyName: "Stale Edit",
        selectionRounds: staleRounds,
      });

    expect(staleEditResponse.status).toBe(409);
    const savedDrive = await Drive.findById(drive._id);
    expect(savedDrive.companyName).toBe(drive.companyName);
    expect(savedDrive.selectionRounds[0].result).toBe("Cleared");
    expect(savedDrive.selectionRounds[1].result).toBe("Pending");
  });

  test("atomically allows only one update for the same revision", async () => {
    const drive = await Drive.create(validDrive());
    const revision = drive.__v;

    const responses = await Promise.all([
      request(app)
        .put(`/api/drives/${drive._id}`)
        .send({ __v: revision, ctc: 8 }),
      request(app)
        .put(`/api/drives/${drive._id}`)
        .send({ __v: revision, ctc: 9 }),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([
      200,
      409,
    ]);
    expect([8, 9]).toContain((await Drive.findById(drive._id)).ctc);
  });

  test("returns 400 for invalid IDs and 404 for nonexistent IDs", async () => {
    const invalidResponse = await request(app).get("/api/drives/not-an-object-id");
    expect(invalidResponse.status).toBe(400);

    const nonexistentId = new mongoose.Types.ObjectId();
    const missingResponse = await request(app).get(
      `/api/drives/${nonexistentId}`
    );
    expect(missingResponse.status).toBe(404);
  });

  test("updates selection rounds and keeps application status consistent", async () => {
    const drive = await Drive.create(validDrive());
    const roundId = drive.selectionRounds[0]._id;

    const clearedResponse = await request(app)
      .patch(`/api/drives/${drive._id}/rounds/${roundId}`)
      .send({ result: "Cleared", notes: "Completed" });

    expect(clearedResponse.status).toBe(200);
    expect(clearedResponse.body.data.applicationStatus).toBe("In Progress");
    expect(clearedResponse.body.data.selectionRounds[0].notes).toBe(
      "Completed"
    );

    const failedResponse = await request(app)
      .patch(
        `/api/drives/${drive._id}/rounds/${drive.selectionRounds[1]._id}`
      )
      .send({ result: "Failed" });

    expect(failedResponse.status).toBe(200);
    expect(failedResponse.body.data.applicationStatus).toBe("Rejected");

    const reversedFailureResponse = await request(app)
      .patch(
        `/api/drives/${drive._id}/rounds/${drive.selectionRounds[1]._id}`
      )
      .send({ result: "Pending" });
    expect(reversedFailureResponse.status).toBe(200);
    expect(reversedFailureResponse.body.data.applicationStatus).toBe(
      "In Progress"
    );

    const clearedAllResponse = await request(app)
      .patch(
        `/api/drives/${drive._id}/rounds/${drive.selectionRounds[1]._id}`
      )
      .send({ result: "Cleared" });
    expect(
      clearedAllResponse.body.data.selectionRounds.map((round) => round.result)
    ).toEqual(["Cleared", "Cleared"]);
    expect(clearedAllResponse.body.data.applicationStatus).toBe("In Progress");
    expect(clearedAllResponse.body.data.applicationStatus).not.toBe("Selected");
  });

  test("reverses a failed round to cleared and updates application status", async () => {
    const drive = await Drive.create(
      validDrive({ applicationStatus: "Registered" })
    );
    const roundId = drive.selectionRounds[0]._id;

    await request(app)
      .patch(`/api/drives/${drive._id}/rounds/${roundId}`)
      .send({ result: "Failed" });
    const response = await request(app)
      .patch(`/api/drives/${drive._id}/rounds/${roundId}`)
      .send({ result: "Cleared" });

    expect(response.status).toBe(200);
    expect(response.body.data.applicationStatus).toBe("In Progress");
  });

  test("reverses a cleared round without marking the application selected", async () => {
    const drive = await Drive.create(
      validDrive({ applicationStatus: "Registered" })
    );
    const roundId = drive.selectionRounds[0]._id;

    await request(app)
      .patch(`/api/drives/${drive._id}/rounds/${roundId}`)
      .send({ result: "Cleared" });
    const response = await request(app)
      .patch(`/api/drives/${drive._id}/rounds/${roundId}`)
      .send({ result: "Pending" });

    expect(response.status).toBe(200);
    expect(response.body.data.applicationStatus).toBe("Registered");
    expect(response.body.data.applicationStatus).not.toBe("Selected");
  });

  test("does not override a company-confirmed selection when rounds change", async () => {
    const drive = await Drive.create(
      validDrive({ applicationStatus: "Selected" })
    );
    const response = await request(app)
      .patch(`/api/drives/${drive._id}/rounds/${drive.selectionRounds[0]._id}`)
      .send({ result: "Failed" });

    expect(response.status).toBe(200);
    expect(response.body.data.applicationStatus).toBe("Selected");
  });

  test("rejects invalid round results", async () => {
    const drive = await Drive.create(validDrive());

    const response = await request(app)
      .patch(
        `/api/drives/${drive._id}/rounds/${drive.selectionRounds[0]._id}`
      )
      .send({ result: "Passed" });

    expect(response.status).toBe(400);
  });

  test("validates selection round IDs, names, dates, and notes", async () => {
    const drive = await Drive.create(validDrive());
    const roundId = drive.selectionRounds[0]._id;
    const basePath = `/api/drives/${drive._id}/rounds`;

    expect(
      (await request(app).patch(`${basePath}/invalid-id`).send({ notes: "x" }))
        .status
    ).toBe(400);
    expect(
      (await request(app)
        .patch(`${basePath}/${roundId}`)
        .send({ name: "" })).status
    ).toBe(400);
    expect(
      (await request(app)
        .patch(`${basePath}/${roundId}`)
        .send({ scheduledDate: "not-a-date" })).status
    ).toBe(400);
    expect(
      (await request(app)
        .patch(`${basePath}/${roundId}`)
        .send({ notes: "x".repeat(1001) })).status
    ).toBe(400);
  });

  test("validates cross-field drive dates on partial updates", async () => {
    const drive = await Drive.create(validDrive());
    const laterDeadline = new Date(Date.now() + 40 * 24 * 60 * 60 * 1000);

    const deadlineResponse = await request(app)
      .put(`/api/drives/${drive._id}`)
      .send({ registrationDeadline: laterDeadline });
    expect(deadlineResponse.status).toBe(400);
    expect((await Drive.findById(drive._id)).registrationDeadline).toEqual(
      drive.registrationDeadline
    );

    const earlierDriveDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    const driveDateResponse = await request(app)
      .put(`/api/drives/${drive._id}`)
      .send({ driveDate: earlierDriveDate });
    expect(driveDateResponse.status).toBe(400);
  });

  test("reconciles full drive updates with recruitment-round status transitions", async () => {
    const drive = await Drive.create(
      validDrive({ applicationStatus: "Registered" })
    );
    const updatedRounds = drive.selectionRounds.map((round, index) => ({
      ...round.toObject(),
      result: index === 0 ? "Cleared" : "Pending",
    }));

    const inProgressResponse = await request(app)
      .put(`/api/drives/${drive._id}`)
      .send({
        __v: drive.__v,
        applicationStatus: "Registered",
        selectionRounds: updatedRounds,
      });

    expect(inProgressResponse.status).toBe(200);
    expect(inProgressResponse.body.data.applicationStatus).toBe("In Progress");
    expect(inProgressResponse.body.data.applicationStatus).not.toBe("Selected");

    const clearedResponse = await request(app)
      .put(`/api/drives/${drive._id}`)
      .send({
        __v: inProgressResponse.body.data.__v,
        applicationStatus: "In Progress",
        selectionRounds: [],
      });

    expect(clearedResponse.status).toBe(200);
    expect(clearedResponse.body.data.applicationStatus).toBe("Registered");
    expect(clearedResponse.body.data.applicationStatus).not.toBe("Selected");

    const confirmedResponse = await request(app)
      .put(`/api/drives/${drive._id}`)
      .send({
        __v: clearedResponse.body.data.__v,
        applicationStatus: "Selected",
      });

    expect(confirmedResponse.status).toBe(200);
    expect(confirmedResponse.body.data.applicationStatus).toBe("Selected");
  });

  test("rejects empty, unsupported, and invalid drive update bodies", async () => {
    const drive = await Drive.create(validDrive());
    const path = `/api/drives/${drive._id}`;

    for (const body of [{}, { unsupportedField: "ignored" }, null, []]) {
      const response = await request(app).put(path).send(body);
      expect(response.status).toBe(400);
    }

    const invalidValueResponse = await request(app)
      .put(path)
      .send({ ctc: "not-a-number" });
    expect(invalidValueResponse.status).toBe(400);
    expect((await Drive.findById(drive._id)).ctc).toBe(drive.ctc);
  });

  test("whitelists drive fields and ignores protected fields on create and update", async () => {
    const suppliedId = new mongoose.Types.ObjectId();
    const suppliedTimestamp = "2000-01-01T00:00:00.000Z";
    const createResponse = await request(app)
      .post("/api/drives")
      .send(
        validDrive({
          _id: suppliedId,
          createdAt: suppliedTimestamp,
          updatedAt: suppliedTimestamp,
          __v: 999,
          isAdmin: true,
          unknownField: "not persisted",
        })
      );

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.data._id).not.toBe(String(suppliedId));
    expect(createResponse.body.data.createdAt).not.toBe(suppliedTimestamp);
    expect(createResponse.body.data.isAdmin).toBeUndefined();
    expect(createResponse.body.data.unknownField).toBeUndefined();

    const driveId = createResponse.body.data._id;
    const originalCreatedAt = createResponse.body.data.createdAt;
    const updateResponse = await request(app)
      .put(`/api/drives/${driveId}`)
      .send({
        companyName: "Updated Company",
        _id: suppliedId,
        createdAt: suppliedTimestamp,
        updatedAt: suppliedTimestamp,
        isAdmin: true,
        unknownField: "not persisted",
      });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data._id).toBe(driveId);
    expect(updateResponse.body.data.companyName).toBe("Updated Company");
    expect(updateResponse.body.data.createdAt).toBe(originalCreatedAt);
    expect(updateResponse.body.data.isAdmin).toBeUndefined();
    expect(updateResponse.body.data.unknownField).toBeUndefined();
  });

  test("rejects unsupported filters and treats search input literally", async () => {
    await Drive.create(validDrive({ companyName: "Acme [Labs]" }));

    for (const query of [
      { status: "Unknown" },
      { deadlineStatus: "Soon" },
      { eligibility: "maybe" },
      { sort: "random" },
      { status: ["Registered", "Rejected"] },
    ]) {
      const response = await request(app).get("/api/drives").query(query);
      expect(response.status).toBe(400);
    }

    const literalSearch = await request(app)
      .get("/api/drives")
      .query({ search: "[" });
    expect(literalSearch.status).toBe(200);
    expect(literalSearch.body.count).toBe(1);

    const oversizedSearch = await request(app)
      .get("/api/drives")
      .query({ search: "x".repeat(201) });
    expect(oversizedSearch.status).toBe(400);
  });

  test("keeps an application status when selection rounds are cleared", async () => {
    const drive = await Drive.create(
      validDrive({ applicationStatus: "In Progress" })
    );
    const response = await request(app)
      .put(`/api/drives/${drive._id}`)
      .send({ selectionRounds: [] });

    expect(response.status).toBe(200);
    expect(response.body.data.selectionRounds).toHaveLength(0);
    expect(response.body.data.applicationStatus).toBe("In Progress");
  });
});

describe("Profile and statistics APIs", () => {
  test("returns null when the singleton profile has not been created", async () => {
    const response = await request(app).get("/api/profile");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, data: null });
  });

  test("creates and retrieves the single student profile", async () => {
    const createResponse = await request(app).put("/api/profile").send({
      studentName: "Test Student",
      academicBranch: "CSE",
      cgpa: 8.5,
      activeBacklogs: 0,
      graduationYear: 2027,
    });

    expect(createResponse.status).toBe(200);
    expect(createResponse.body.data.academicBranch).toBe("CSE");

    const profileCount = await Profile.countDocuments();
    expect(profileCount).toBe(1);

    const getResponse = await request(app).get("/api/profile");
    expect(getResponse.status).toBe(200);
    expect(getResponse.body.data.cgpa).toBe(8.5);
  });

  test("supports partial saves, zero values and server-calculated eligibility", async () => {
    const firstSave = await request(app).put("/api/profile").send({
      cgpa: 0,
      activeBacklogs: 0,
    });

    expect(firstSave.status).toBe(200);
    expect(firstSave.body.data.cgpa).toBe(0);
    expect(firstSave.body.data.activeBacklogs).toBe(0);
    expect(firstSave.body.data.studentName).toBe("");

    const secondSave = await request(app).put("/api/profile").send({
      studentName: "Zero Student",
      academicBranch: "cSe",
      graduationYear: 2027,
    });

    expect(secondSave.status).toBe(200);
    expect(secondSave.body.data.cgpa).toBe(0);
    expect(secondSave.body.data.activeBacklogs).toBe(0);

    await Drive.create(
      validDrive({
        minimumCgpa: 0,
        eligibleBranches: ["CSE"],
        maxActiveBacklogs: 0,
      })
    );
    const eligibleResponse = await request(app).get("/api/drives");
    expect(eligibleResponse.body.data[0].eligibility).toEqual({
      complete: true,
      eligible: true,
      reasons: [],
    });

    const branchUpdate = await request(app)
      .put("/api/profile")
      .send({ academicBranch: "ECE" });
    expect(branchUpdate.status).toBe(200);

    const ineligibleResponse = await request(app).get("/api/drives");
    expect(ineligibleResponse.body.data[0].eligibility.complete).toBe(true);
    expect(ineligibleResponse.body.data[0].eligibility.eligible).toBe(false);
    expect(ineligibleResponse.body.data[0].eligibility.reasons).toContain(
      "Branch ECE is not eligible for this drive"
    );

    const clearResponse = await request(app).put("/api/profile").send({
      studentName: "",
      academicBranch: "",
      cgpa: null,
      activeBacklogs: null,
      graduationYear: null,
    });
    expect(clearResponse.status).toBe(200);
    expect(clearResponse.body.data).toMatchObject({
      studentName: "",
      academicBranch: "",
      cgpa: null,
      activeBacklogs: null,
      graduationYear: null,
    });

    const incompleteResponse = await request(app).get("/api/drives");
    expect(incompleteResponse.body.data[0].eligibility.complete).toBe(false);
  });

  test("whitelists profile fields and rejects empty profile updates", async () => {
    const suppliedId = new mongoose.Types.ObjectId();
    const suppliedTimestamp = "2000-01-01T00:00:00.000Z";
    const emptyResponse = await request(app).put("/api/profile").send({});
    expect(emptyResponse.status).toBe(400);

    const unsupportedResponse = await request(app)
      .put("/api/profile")
      .send({ isAdmin: true, singletonKey: "other-profile" });
    expect(unsupportedResponse.status).toBe(400);
    expect(await Profile.countDocuments()).toBe(0);

    const response = await request(app)
      .put("/api/profile")
      .send({
        studentName: "Whitelisted Student",
        singletonKey: "other-profile",
        _id: suppliedId,
        createdAt: suppliedTimestamp,
        updatedAt: suppliedTimestamp,
        isAdmin: true,
        unknownField: "not persisted",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.singletonKey).toBe("single-student-profile");
    expect(response.body.data._id).not.toBe(String(suppliedId));
    expect(response.body.data.createdAt).not.toBe(suppliedTimestamp);
    expect(response.body.data.isAdmin).toBeUndefined();
    expect(response.body.data.unknownField).toBeUndefined();
  });

  test("rejects invalid profile values", async () => {
    const response = await request(app).put("/api/profile").send({
      cgpa: 11,
      activeBacklogs: -1,
    });

    expect(response.status).toBe(400);
  });

  test("returns dynamically calculated dashboard statistics", async () => {
    await Profile.create({
      studentName: "Test Student",
      academicBranch: "CSE",
      cgpa: 8.5,
      activeBacklogs: 0,
      graduationYear: 2027,
    });
    await Drive.create([
      validDrive(),
      validDrive({
        companyName: "Selected Company",
        applicationStatus: "Selected",
        minimumCgpa: 9,
        eligibleBranches: ["ECE"],
      }),
      validDrive({
        companyName: "Rejected Company",
        applicationStatus: "Rejected",
      }),
    ]);

    const response = await request(app).get("/api/stats");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      totalDrives: 3,
      eligibleDrives: 2,
      upcomingDrives: 3,
      registeredDrives: 2,
      applicationsInProgress: 0,
      selectedApplications: 1,
      rejectedApplications: 1,
      upcomingRegistrationDeadlines: 3,
    });
  });
});
