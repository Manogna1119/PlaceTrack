const mongoose = require("mongoose");
const { URL } = require("node:url");

const ROUND_RESULTS = ["Pending", "Cleared", "Failed", "Skipped"];
const APPLICATION_STATUSES = [
  "Not Registered",
  "Registered",
  "In Progress",
  "Selected",
  "Rejected",
  "Withdrawn",
];

const selectionRoundSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Selection round name is required"],
      trim: true,
      maxlength: [100, "Selection round name cannot exceed 100 characters"],
    },
    scheduledDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, "Notes cannot exceed 1000 characters"],
      default: "",
    },
    result: {
      type: String,
      enum: ROUND_RESULTS,
      default: "Pending",
    },
  },
  { _id: true }
);

const driveSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      maxlength: [150, "Company name cannot exceed 150 characters"],
    },
    jobRole: {
      type: String,
      required: [true, "Job role is required"],
      trim: true,
      maxlength: [150, "Job role cannot exceed 150 characters"],
    },
    ctc: {
      type: Number,
      required: [true, "CTC is required"],
      min: [0, "CTC cannot be negative"],
    },
    jobLocation: {
      type: String,
      required: [true, "Job location is required"],
      trim: true,
      maxlength: [200, "Job location cannot exceed 200 characters"],
    },
    employmentType: {
      type: String,
      required: [true, "Employment type is required"],
      enum: ["Full-time", "Internship", "Internship + PPO", "Contract"],
    },
    minimumCgpa: {
      type: Number,
      required: [true, "Minimum CGPA is required"],
      min: [0, "Minimum CGPA cannot be less than 0"],
      max: [10, "Minimum CGPA cannot exceed 10"],
    },
    eligibleBranches: {
      type: [String],
      required: [true, "Eligible academic branches are required"],
      validate: {
        validator: (branches) =>
          Array.isArray(branches) &&
          branches.length > 0 &&
          branches.every((branch) => typeof branch === "string" && branch.trim()),
        message: "At least one eligible academic branch is required",
      },
    },
    maxActiveBacklogs: {
      type: Number,
      required: [true, "Maximum active backlogs is required"],
      min: [0, "Maximum active backlogs cannot be negative"],
      validate: {
        validator: Number.isInteger,
        message: "Maximum active backlogs must be a whole number",
      },
    },
    registrationDeadline: {
      type: Date,
      required: [true, "Registration deadline is required"],
    },
    driveDate: {
      type: Date,
      required: [true, "Drive date is required"],
    },
    registrationLink: {
      type: String,
      trim: true,
      maxlength: [2048, "Registration link cannot exceed 2048 characters"],
      validate: {
        validator: (value) => {
          if (!value) {
            return true;
          }
          try {
            return ["http:", "https:"].includes(new URL(value).protocol);
          } catch {
            return false;
          }
        },
        message: "Registration link must be a valid HTTP or HTTPS URL",
      },
      default: "",
    },
    jobDescription: {
      type: String,
      trim: true,
      maxlength: [5000, "Job description cannot exceed 5000 characters"],
      default: "",
    },
    applicationStatus: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: "Not Registered",
    },
    selectionRounds: {
      type: [selectionRoundSchema],
      default: [],
    },
    additionalNotes: {
      type: String,
      trim: true,
      maxlength: [2000, "Additional notes cannot exceed 2000 characters"],
      default: "",
    },
  },
  { timestamps: true, optimisticConcurrency: true }
);

driveSchema.pre("validate", function () {
  if (
    this.driveDate &&
    this.registrationDeadline &&
    this.driveDate < this.registrationDeadline
  ) {
    this.invalidate("driveDate", "Drive date cannot be before the registration deadline");
  }
});

module.exports = mongoose.model("Drive", driveSchema);
