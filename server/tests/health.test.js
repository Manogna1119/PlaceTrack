const request = require("supertest");
const app = require("../app");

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
});
