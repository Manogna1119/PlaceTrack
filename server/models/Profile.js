const mongoose = require("mongoose");

const profileSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: "single-student-profile",
      immutable: true,
    },
    studentName: {
      type: String,
      trim: true,
      maxlength: [100, "Student name cannot exceed 100 characters"],
      default: "",
    },
    academicBranch: {
      type: String,
      trim: true,
      maxlength: [100, "Academic branch cannot exceed 100 characters"],
      default: "",
    },
    cgpa: {
      type: Number,
      min: [0, "CGPA cannot be less than 0"],
      max: [10, "CGPA cannot exceed 10"],
      default: null,
    },
    activeBacklogs: {
      type: Number,
      min: [0, "Active backlogs cannot be negative"],
      validate: {
        validator: (value) =>
          value === null || value === undefined || Number.isInteger(value),
        message: "Active backlogs must be a whole number",
      },
      default: null,
    },
    graduationYear: {
      type: Number,
      min: [1900, "Graduation year is invalid"],
      max: [2100, "Graduation year is invalid"],
      validate: {
        validator: (value) =>
          value === null || value === undefined || Number.isInteger(value),
        message: "Graduation year must be a whole number",
      },
      default: null,
    },
  },
  { timestamps: true }
);

profileSchema.index({ singletonKey: 1 }, { unique: true });

module.exports = mongoose.model("Profile", profileSchema);
