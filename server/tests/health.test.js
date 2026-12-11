const request = require("supertest");
const express = require("express");
const app = require("../app");
const { errorHandler } = require("../middleware/errorHandler");

describe("PlaceTrack health endpoint", () => {
  test("GET /api/health returns a successful response", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "PlaceTrack API is running",
    });
  });

  test("GET /api/unknown returns a 404 JSON error", async () => {
    const response = await request(app).get("/api/unknown");

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain("Route not found");
  });

  test("malformed JSON receives a 400 response", async () => {
    const response = await request(app)
      .post("/api/drives")
      .set("Content-Type", "application/json")
      .send('{"companyName":');

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toEqual(expect.any(String));
  });

  test("generic server errors do not expose internal details", async () => {
    const errorApp = express();
    errorApp.get("/failure", () => {
      throw new Error("database password and internal stack details");
    });
    errorApp.use(errorHandler);

    const errorLog = jest.spyOn(console, "error").mockImplementation(() => {});
    try {
      const response = await request(errorApp).get("/failure");

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        success: false,
        message: "Internal server error",
      });
      expect(errorLog).toHaveBeenCalled();
    } finally {
      errorLog.mockRestore();
    }
  });
});
