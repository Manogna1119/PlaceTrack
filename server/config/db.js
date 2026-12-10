const mongoose = require("mongoose");
const dns = require("dns");

async function configureAtlasDns(uri) {
  if (!uri.startsWith("mongodb+srv://")) {
    return;
  }

  const hostMatch = uri.match(/@([^/?]+)/);
  if (!hostMatch) {
    return;
  }

  const srvHost = `_mongodb._tcp.${hostMatch[1]}`;

  try {
    await new Promise((resolve, reject) => {
      dns.resolveSrv(srvHost, (error, records) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(records);
      });
    });
  } catch (error) {
    dns.setServers(["1.1.1.1", "8.8.8.8"]);
  }
}

async function connectDatabase(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error("MONGODB_URI is not configured");
  }

  await configureAtlasDns(uri);
  await mongoose.connect(uri);
  console.log("MongoDB Atlas connected");
}

async function disconnectDatabase() {
  await mongoose.disconnect();
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
};
