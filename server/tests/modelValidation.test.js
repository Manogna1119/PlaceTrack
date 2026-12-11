const Drive = require("../models/Drive");
const Profile = require("../models/Profile");

function validDrive(overrides = {}) {
  return new Drive({
    companyName: "Frigga Cloud",
    jobRole: "Software Developer Intern",
    ctc: 6,
    jobLocation: "Bengaluru",
    employmentType: "Full-time",
    minimumCgpa: 7,
    eligibleBranches: ["CSE", "IT"],
    maxActiveBacklogs: 1,
    registrationDeadline: new Date("2026-12-20T23:59:59.000Z"),
    driveDate: new Date("2027-01-10T09:00:00.000Z"),
    registrationLink: "https://example.com/apply",
    jobDescription: "Build and test MERN applications.",
    applicationStatus: "Not Registered",
    selectionRounds: [
      {
        name: "Aptitude test",
        result: "Pending",
      },
    ],
    additionalNotes: "",
    ...overrides,
  });
}

describe("Mongoose model validation", () => {
  test("accepts a valid placement drive", async () => {
    await expect(validDrive().validate()).resolves.toBeUndefined();
  });

  test("rejects a drive with negative CTC", async () => {
    const drive = validDrive({ ctc: -1 });
    await expect(drive.validate()).rejects.toMatchObject({
      errors: expect.objectContaining({
        ctc: expect.any(Object),
      }),
    });
  });

  test("rejects CGPA outside the 0 to 10 range", async () => {
    const drive = validDrive({ minimumCgpa: 10.1 });
    await expect(drive.validate()).rejects.toMatchObject({
      errors: expect.objectContaining({
        minimumCgpa: expect.any(Object),
      }),
    });
  });

  test("rejects negative and fractional active backlogs", async () => {
    const negativeDrive = validDrive({ maxActiveBacklogs: -1 });
    const fractionalDrive = validDrive({ maxActiveBacklogs: 1.5 });

    await expect(negativeDrive.validate()).rejects.toBeDefined();
    await expect(fractionalDrive.validate()).rejects.toBeDefined();
  });

  test("rejects a drive date before the registration deadline", async () => {
    const drive = validDrive({
      driveDate: new Date("2026-12-18T09:00:00.000Z"),
    });
    await expect(drive.validate()).rejects.toMatchObject({
      errors: expect.objectContaining({
        driveDate: expect.any(Object),
      }),
    });
  });

  test("accepts only HTTP and HTTPS registration links", async () => {
    await expect(
      validDrive({ registrationLink: "http://careers.example.com/apply" }).validate()
    ).resolves.toBeUndefined();
    await expect(
      validDrive({ registrationLink: "javascript:alert(1)" }).validate()
    ).rejects.toMatchObject({
      errors: expect.objectContaining({
        registrationLink: expect.any(Object),
      }),
    });
  });

  test("rejects incomplete required drive fields", async () => {
    const drive = new Drive({ companyName: "Incomplete" });
    await expect(drive.validate()).rejects.toBeDefined();
  });

  test("accepts an incomplete profile while displaying its completeness as optional", async () => {
    const profile = new Profile({ studentName: "Student One" });
    await expect(profile.validate()).resolves.toBeUndefined();
  });

  test("rejects invalid student CGPA and backlogs", async () => {
    const invalidCgpa = new Profile({ cgpa: 11 });
    const invalidBacklogs = new Profile({ activeBacklogs: 1.5 });

    await expect(invalidCgpa.validate()).rejects.toBeDefined();
    await expect(invalidBacklogs.validate()).rejects.toBeDefined();
  });
});
