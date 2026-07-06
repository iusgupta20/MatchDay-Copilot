import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../server/app.js";

describe("POST /api/assistant", () => {
  it("returns mock reply for a fan request", async () => {
    const response = await request(app)
      .post("/api/assistant")
      .send({
        role: "Fan",
        message: "How do I get to Gate C?",
        language: "en",
        sessionId: "test-session"
      });

    expect(response.status).toBe(200);
    expect(response.body.reply).toContain("Gate");
    expect(response.body.meta.provider).toBe("mock");
  });

  it("validates malformed request payload", async () => {
    const response = await request(app)
      .post("/api/assistant")
      .send({ role: "Fan", message: "", language: "en", sessionId: "s" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid request");
  });
});
