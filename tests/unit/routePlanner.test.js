import { describe, expect, it } from "vitest";
import { chooseLeastCongestedGate, suggestRouteForSeat } from "../../server/services/routePlanner.js";

const feed = [
  { gate: "Gate A", capacityPct: 68, stepFree: true },
  { gate: "Gate B", capacityPct: 42, stepFree: false },
  { gate: "Gate C", capacityPct: 37, stepFree: true }
];

const seatingZones = [
  { zone: "A", primaryGate: "Gate A", fallbackGates: ["Gate C"] },
  { zone: "B", primaryGate: "Gate B", fallbackGates: ["Gate A"] }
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

  it("returns null when no gate matches filters", () => {
    const result = chooseLeastCongestedGate(feed, ["Gate B"], true);
    expect(result).toBeNull();
  });
});

describe("suggestRouteForSeat", () => {
  it("chooses least congested gate from seat zone candidates", () => {
    const result = suggestRouteForSeat({
      crowdDensity: feed,
      seatingZones,
      seatZone: "B",
      requireStepFree: false
    });

    expect(result.gate).toBe("Gate B");
    expect(result.route).toContain("Concourse B");
  });

  it("returns null for unknown seat zone", () => {
    const result = suggestRouteForSeat({
      crowdDensity: feed,
      seatingZones,
      seatZone: "Z",
      requireStepFree: false
    });
    expect(result).toBeNull();
  });
});
