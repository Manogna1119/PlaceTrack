function calculateEligibility(profile, drive) {
  if (
    !profile ||
    !profile.studentName ||
    !profile.academicBranch ||
    profile.cgpa === null ||
    profile.cgpa === undefined ||
    profile.activeBacklogs === null ||
    profile.activeBacklogs === undefined ||
    !profile.graduationYear
  ) {
    return {
      complete: false,
      eligible: false,
      reasons: ["Complete your student profile before checking eligibility"],
    };
  }

  const reasons = [];
  const eligibleBranches = Array.isArray(drive.eligibleBranches)
    ? drive.eligibleBranches.map((branch) => String(branch).trim().toLowerCase())
    : [];

  if (profile.cgpa < drive.minimumCgpa) {
    reasons.push(
      `CGPA ${profile.cgpa} is below the required CGPA ${drive.minimumCgpa}`
    );
  }

  const acceptsAllBranches = eligibleBranches.includes("all");
  const branchIsEligible =
    acceptsAllBranches ||
    eligibleBranches.includes(profile.academicBranch.trim().toLowerCase());
  if (!branchIsEligible) {
    reasons.push(
      `Branch ${profile.academicBranch} is not eligible for this drive`
    );
  }

  if (profile.activeBacklogs > drive.maxActiveBacklogs) {
    reasons.push(
      `Active backlogs ${profile.activeBacklogs} exceed the allowed maximum ${drive.maxActiveBacklogs}`
    );
  }

  return {
    complete: true,
    eligible: reasons.length === 0,
    reasons,
  };
}

module.exports = {
  calculateEligibility,
};
