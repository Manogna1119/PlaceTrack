require("dotenv").config({ quiet: true });

const app = require("./app");
const { connectDatabase } = require("./config/db");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDatabase();
    app.listen(PORT, () => {
      console.log(`PlaceTrack server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Unable to start PlaceTrack server");
    console.error(error.message);
    process.exit(1);
  }
}

startServer();
