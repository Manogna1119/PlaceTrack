const { calculateEligibility } = require("../utils/eligibility");
const {
  getDeadlineFilter,
  getDeadlineStatus,
} = require("../utils/driveStatus");
const { normalizeRegistrationDeadline } = require("../utils/date");
const { assertSafeTestDatabase } = require("./helpers/testDatabaseSafety");

describe("Eligibility utility", () => {
  const drive = {
    minimumCgpa: 7,
    eligibleBranches: ["CSE", "IT"],
    maxActiveBacklogs: 1,
  };

  test("marks an exact boundary profile eligible", () => {
    const result = calculateEligibility(
      {
        studentName: "Student",
        academicBranch: "CSE",
        cgpa: 7,
        activeBacklogs: 1,
        graduationYear: 2027,
      },
      drive
    );

    expect(result.complete).toBe(true);
    expect(result.eligible).toBe(true);
    expect(result.reasons).toEqual([]);
  });

  test("returns clear reasons for CGPA, branch and backlog failures", () => {
    const result = calculateEligibility(
      {
        studentName: "Student",
        academicBranch: "ECE",
        cgpa: 6,
        activeBacklogs: 2,
        graduationYear: 2027,
      },
      drive
    );

    expect(result.eligible).toBe(false);
    expect(result.reasons).toHaveLength(3);
  });

  test("marks CGPA below the drive minimum ineligible", () => {
    const result = calculateEligibility(
      {
        studentName: "Student",
        academicBranch: "CSE",
        cgpa: 6.99,
        activeBacklogs: 0,
        graduationYear: 2027,
      },
      drive
    );

    expect(result.complete).toBe(true);
    expect(result.eligible).toBe(false);
    expect(result.reasons).toEqual([
      "CGPA 6.99 is below the required CGPA 7",
    ]);
  });

  test("marks excess active backlogs ineligible", () => {
    const result = calculateEligibility(
      {
        studentName: "Student",
        academicBranch: "CSE",
        cgpa: 8,
        activeBacklogs: 2,
        graduationYear: 2027,
      },
      drive
    );

    expect(result.complete).toBe(true);
    expect(result.eligible).toBe(false);
    expect(result.reasons).toEqual([
      "Active backlogs 2 exceed the allowed maximum 1",
    ]);
  });

  test("matches eligible branches case-insensitively", () => {
    const result = calculateEligibility(
      {
        studentName: "Student",
        academicBranch: "cSe",
        cgpa: 8,
        activeBacklogs: 0,
        graduationYear: 2027,
      },
      drive
    );

    expect(result.eligible).toBe(true);
    expect(result.reasons).toEqual([]);
  });

  test.each(["ALL", "all", "  AlL  "])(
    "treats %s as a wildcard for any branch",
    (allBranches) => {
      const result = calculateEligibility(
        {
          studentName: "Student",
          academicBranch: " AI & DS ",
          cgpa: 8,
          activeBacklogs: 0,
          graduationYear: 2027,
        },
        { ...drive, eligibleBranches: [allBranches] }
      );

      expect(result.complete).toBe(true);
      expect(result.eligible).toBe(true);
      expect(result.reasons).toEqual([]);
    }
  );

  test("does not let the ALL wildcard bypass a failing CGPA", () => {
    const result = calculateEligibility(
      {
        studentName: "Student",
        academicBranch: "AI & DS",
        cgpa: 6,
        activeBacklogs: 0,
        graduationYear: 2027,
      },
      { ...drive, eligibleBranches: ["ALL"] }
    );

    expect(result.complete).toBe(true);
    expect(result.eligible).toBe(false);
    expect(result.reasons).toEqual([
      "CGPA 6 is below the required CGPA 7",
    ]);
  });

  test("rejects a branch not listed when the ALL wildcard is absent", () => {
    const result = calculateEligibility(
      {
        studentName: "Student",
        academicBranch: "AI & DS",
        cgpa: 8,
        activeBacklogs: 0,
        graduationYear: 2027,
      },
      drive
    );

    expect(result.complete).toBe(true);
    expect(result.eligible).toBe(false);
    expect(result.reasons).toEqual([
      "Branch AI & DS is not eligible for this drive",
    ]);
  });

  test("treats a CGPA of zero as a complete profile value", () => {
    const result = calculateEligibility(
      {
        studentName: "Student",
        academicBranch: "CSE",
        cgpa: 0,
        activeBacklogs: 0,
        graduationYear: 2027,
      },
      { ...drive, minimumCgpa: 0 }
    );

    expect(result.complete).toBe(true);
    expect(result.eligible).toBe(true);
    expect(result.reasons).toEqual([]);
  });

  test("does not mark incomplete profiles as ineligible", () => {
    const result = calculateEligibility(
      { studentName: "", academicBranch: "", cgpa: null },
      drive
    );

    expect(result.complete).toBe(false);
    expect(result.eligible).toBe(false);
    expect(result.reasons).toContain(
      "Complete your student profile before checking eligibility"
    );
  });
});

describe("Registration deadline date normalization", () => {
  test("normalizes a date-only value to the end of that day in IST", () => {
    expect(normalizeRegistrationDeadline("2027-01-15")).toEqual(
      new Date("2027-01-15T18:29:59.999Z")
    );
  });

  test("leaves explicit ISO timestamps and timezone offsets untouched", () => {
    const timestamp = "2027-01-15T23:59:59.999+05:30";

    expect(normalizeRegistrationDeadline(timestamp)).toBe(timestamp);
    expect(new Date(timestamp).toISOString()).toBe(
      "2027-01-15T18:29:59.999Z"
    );
  });
});

describe("Deadline status utility", () => {
  const now = new Date("2026-12-10T12:00:00.000Z");

  test("returns Open beyond three days", () => {
    expect(
      getDeadlineStatus("2026-12-20T12:00:00.000Z", now)
    ).toBe("Open");
  });

  test("returns Closing Soon within three days", () => {
    expect(
      getDeadlineStatus("2026-12-13T12:00:00.000Z", now)
    ).toBe("Closing Soon");
  });

  test("returns Closed for a past deadline", () => {
    expect(
      getDeadlineStatus("2026-12-09T12:00:00.000Z", now)
    ).toBe("Closed");
  });

  test("closes at the exact deadline and treats the exact three-day boundary as closing soon", () => {
    expect(getDeadlineStatus(now, now)).toBe("Closed");
    expect(
      getDeadlineStatus(new Date(now.getTime() - 1), now)
    ).toBe("Closed");
    expect(
      getDeadlineStatus(
        new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
        now
      )
    ).toBe("Closing Soon");
    expect(
      getDeadlineStatus(
        new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000 + 1),
        now
      )
    ).toBe("Open");
  });

  test("uses deadline filters with matching inclusive and exclusive boundaries", () => {
    const atDeadline = new Date(now);
    const afterDeadline = new Date(now.getTime() + 1);
    const atThreeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const afterThreeDays = new Date(atThreeDays.getTime() + 1);

    expect(getDeadlineFilter("Closed", now)).toEqual({ $lte: atDeadline });
    expect(getDeadlineFilter("Closing Soon", now)).toEqual({
      $gt: atDeadline,
      $lte: atThreeDays,
    });
    expect(getDeadlineFilter("Open", now)).toEqual({ $gt: atThreeDays });
    expect(getDeadlineStatus(afterDeadline, now)).toBe("Closing Soon");
    expect(getDeadlineStatus(afterThreeDays, now)).toBe("Open");
  });
});

describe("Test database safety", () => {
  test("requires an explicitly named isolated test database", () => {
    expect(() =>
      assertSafeTestDatabase("mongodb://localhost:27017/placetrack")
    ).toThrow(/ends in _test or -test/);
    expect(() =>
      assertSafeTestDatabase("mongodb://localhost:27017/placetrack_test")
    ).not.toThrow();
  });

  test("refuses a connection to a database different from the configured test database", () => {
    expect(() =>
      assertSafeTestDatabase(
        "mongodb://localhost:27017/placetrack_test",
        "placetrack"
      )
    ).toThrow(/does not match/);
  });

  test("refuses to target the application database", () => {
    const applicationUri = process.env.MONGODB_URI;
    process.env.MONGODB_URI = "mongodb://localhost:27017/placetrack_test";

    try {
      expect(() =>
        assertSafeTestDatabase(
          "mongodb://localhost:27017/placetrack_test"
        )
      ).toThrow(/application database/);
    } finally {
      if (applicationUri === undefined) {
        delete process.env.MONGODB_URI;
      } else {
        process.env.MONGODB_URI = applicationUri;
      }
    }
  });
});
