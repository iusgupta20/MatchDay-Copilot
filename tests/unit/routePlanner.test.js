import { describe, expect, it } from "vitest";
import { chooseLeastCongestedGate } from "../../server/services/routePlanner.js";

const feed = [
  { gate: "Gate A", capacityPct: 68, stepFree: true },
  { gate: "Gate B", capacityPct: 42, stepFree: false },
  { gate: "Gate C", capacityPct: 37, stepFree: true }
];

describe("chooseLeastCongestedGate", () => {
  it("returns lowest congestion gate when no preference", () => {
    const result = chooseLeastCongestedGate(feed, [], false);
    expect(result.gate).toBe("Gate C");
  });

  it("respects preferred gates", () => {
    const result = chooseLeastCongestedGate(feed, ["Gate A", "Gate B"], false);
    expect(result.gate).toBe("Gate B");
  });

  it("respects step free filter", () => {
    const result = chooseLeastCongestedGate(feed, ["Gate B", "Gate C"], true);
    expect(result.gate).toBe("Gate C");
  });
});
