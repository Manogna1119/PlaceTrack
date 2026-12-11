const express = require("express");
const cors = require("cors");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const driveRoutes = require("./routes/driveRoutes");
const profileRoutes = require("./routes/profileRoutes");
const statsRoutes = require("./routes/statsRoutes");

const app = express();

const allowedOrigins = [
  process.env.CLIENT_ORIGIN || "http://localhost:5173",
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Origin is not allowed by CORS"));
    },
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "PlaceTrack API is running",
  });
});

app.use("/api/drives", driveRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/stats", statsRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
