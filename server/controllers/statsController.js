const Drive = require("../models/Drive");
const Profile = require("../models/Profile");
const { calculateEligibility } = require("../utils/eligibility");
const { getDeadlineStatus } = require("../utils/driveStatus");

async function getStats(req, res) {
  const [drives, profile] = await Promise.all([
    Drive.find(),
    Profile.findOne({ singletonKey: "single-student-profile" }),
  ]);

  const now = new Date();
  const eligibleDrives = drives.filter((drive) =>
    calculateEligibility(profile, drive).eligible
  ).length;

  const upcomingDrives = drives.filter(
    (drive) => drive.driveDate && new Date(drive.driveDate) >= now
  ).length;

  const registeredDrives = drives.filter((drive) =>
    ["Registered", "In Progress", "Selected", "Rejected"].includes(
      drive.applicationStatus
    )
  ).length;

  const upcomingRegistrationDeadlines = drives.filter((drive) => {
    const deadlineStatus = getDeadlineStatus(drive.registrationDeadline, now);
    return (
      drive.registrationDeadline &&
      deadlineStatus !== "Closed"
    );
  }).length;

  res.status(200).json({
    success: true,
    data: {
      totalDrives: drives.length,
      eligibleDrives,
      upcomingDrives,
      registeredDrives,
      applicationsInProgress: drives.filter(
        (drive) => drive.applicationStatus === "In Progress"
      ).length,
      selectedApplications: drives.filter(
        (drive) => drive.applicationStatus === "Selected"
      ).length,
      rejectedApplications: drives.filter(
        (drive) => drive.applicationStatus === "Rejected"
      ).length,
      upcomingRegistrationDeadlines,
    },
  });
}

module.exports = {
  getStats,
};
