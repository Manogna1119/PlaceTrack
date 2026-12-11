function assertSafeTestDatabase(uri, connectedDatabaseName) {
  if (!uri) {
    throw new Error("MONGODB_URI_TEST is required for automated tests");
  }

  let parsedUri;
  try {
    parsedUri = new URL(uri);
  } catch (error) {
    throw new Error("MONGODB_URI_TEST must be a valid MongoDB URI");
  }

  if (!["mongodb:", "mongodb+srv:"].includes(parsedUri.protocol)) {
    throw new Error("MONGODB_URI_TEST must use the MongoDB protocol");
  }

  const databaseName = decodeURIComponent(parsedUri.pathname.slice(1));
  if (!databaseName || !/(?:^|[-_])test$/i.test(databaseName)) {
    throw new Error(
      "MONGODB_URI_TEST must target a database whose name ends in _test or -test"
    );
  }

  const applicationUri = process.env.MONGODB_URI;
  if (applicationUri) {
    let applicationDatabaseName;
    try {
      applicationDatabaseName = decodeURIComponent(
        new URL(applicationUri).pathname.slice(1)
      );
    } catch (error) {
      throw new Error("MONGODB_URI must be valid to verify test database isolation");
    }

    if (applicationDatabaseName === databaseName) {
      throw new Error(
        "MONGODB_URI_TEST must not target the application database"
      );
    }
  }

  if (
    connectedDatabaseName !== undefined &&
    connectedDatabaseName !== databaseName
  ) {
    throw new Error(
      "Connected MongoDB database does not match the isolated test database"
    );
  }

  return databaseName;
}

module.exports = {
  assertSafeTestDatabase,
};
