const express = require("express");
const {
  getDrives,
  getDriveById,
  createDrive,
  updateDrive,
  deleteDrive,
  updateSelectionRound,
} = require("../controllers/driveController");

const router = express.Router();

router.get("/", getDrives);
router.post("/", createDrive);
router.get("/:id", getDriveById);
router.put("/:id", updateDrive);
router.delete("/:id", deleteDrive);
router.patch("/:id/rounds/:roundId", updateSelectionRound);

module.exports = router;
