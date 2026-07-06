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

  it("creates a structured incident entry in volunteer log flow", async () => {
    const response = await request(app)
      .post("/api/assistant")
      .send({
        role: "Volunteer",
        message: "Urgent medical issue near Gate A",
        language: "en",
        sessionId: "volunteer-test",
        action: "logIncident"
      });

    expect(response.status).toBe(200);
    expect(response.body.payload.id).toMatch(/^INC-/);
    expect(response.body.payload.type).toBe("medical");
  });

  it("returns cache hit metadata for repeated identical requests", async () => {
    const payload = {
      role: "Fan",
      message: "Is Gate C crowded?",
      language: "en",
      sessionId: "cache-session"
    };

    const first = await request(app).post("/api/assistant").send(payload);
    const second = await request(app).post("/api/assistant").send(payload);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(first.body.meta.cache).toBe("miss");
    expect(second.body.meta.cache).toBe("hit");
  });
});
