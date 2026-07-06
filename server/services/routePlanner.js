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
