require("dotenv").config({ quiet: true });

const mongoose = require("mongoose");
const { connectDatabase, disconnectDatabase } = require("../config/db");
const { assertSafeTestDatabase } = require("./helpers/testDatabaseSafety");

async function clearTestDatabase() {
  assertSafeTestDatabase(process.env.MONGODB_URI_TEST, mongoose.connection.name);
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

beforeAll(async () => {
  assertSafeTestDatabase(process.env.MONGODB_URI_TEST);
  await connectDatabase(process.env.MONGODB_URI_TEST);
  await clearTestDatabase();
});

afterAll(async () => {
  try {
    if (mongoose.connection.readyState !== 0) {
      await clearTestDatabase();
    }
  } finally {
    await disconnectDatabase();
  }
});
