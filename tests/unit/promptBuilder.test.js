import { describe, expect, it } from "vitest";
import { buildPrompt } from "../../server/services/promptBuilder.js";

describe("buildPrompt", () => {
  it("includes the fan role guide", () => {
    const prompt = buildPrompt({ role: "Fan", message: "Where is Gate 12?", language: "en" });
    expect(prompt.system).toContain("fans navigate");
  });

  it("renders language as human readable", () => {
    const prompt = buildPrompt({ role: "Organizer", message: "status", language: "es" });
    expect(prompt.user).toContain("Language=Spanish");
  });

  it("defaults the action to chat", () => {
    const prompt = buildPrompt({ role: "Volunteer", message: "help", language: "fr" });
    expect(prompt.user).toContain("Action=chat");
  });

  it("includes action-specific guidance in system prompt", () => {
    const prompt = buildPrompt({
      role: "Fan",
      message: "plan route",
      language: "en",
      action: "route"
    });
    expect(prompt.system).toContain("least congested routes");
  });

  it("embeds serialized context", () => {
    const prompt = buildPrompt({
      role: "Fan",
      message: "plan route",
      language: "en",
      context: { seatZone: "B", stepFreeOnly: true }
    });
    expect(prompt.user).toContain('"seatZone":"B"');
    expect(prompt.user).toContain('"stepFreeOnly":true');
  });
});
