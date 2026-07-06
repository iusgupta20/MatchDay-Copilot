export function chooseLeastCongestedGate(crowdDensity, preferredGates, requireStepFree = false) {
  const filtered = crowdDensity.filter((gate) => {
    const matchesGate = preferredGates.length === 0 || preferredGates.includes(gate.gate);
    const matchesAccessibility = !requireStepFree || gate.stepFree;
    return matchesGate && matchesAccessibility;
  });

  if (filtered.length === 0) {
    return null;
  }

  return filtered.reduce((best, current) => (current.capacityPct < best.capacityPct ? current : best));
}

export function suggestRouteForSeat({ crowdDensity, seatingZones, seatZone, requireStepFree = false }) {
  const zoneRule = seatingZones.find((zone) => zone.zone.toUpperCase() === seatZone.toUpperCase());
  if (!zoneRule) {
    return null;
  }

  const gateCandidates = [zoneRule.primaryGate, ...(zoneRule.fallbackGates || [])];
  const chosenGate = chooseLeastCongestedGate(crowdDensity, gateCandidates, requireStepFree);
  if (!chosenGate) {
    return null;
  }

  return {
    gate: chosenGate.gate,
    congestion: chosenGate.capacityPct,
    seatZone: zoneRule.zone,
    route: `Enter via ${chosenGate.gate}, continue to Concourse ${zoneRule.zone}, then follow aisle markers to Zone ${zoneRule.zone}.`
  };
}
