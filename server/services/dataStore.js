import fs from "fs";
import path from "path";

const dataDir = path.resolve(process.cwd(), "data");

function loadJson(fileName) {
  const fullPath = path.join(dataDir, fileName);
  return JSON.parse(fs.readFileSync(fullPath, "utf8"));
}

const state = {
  stadiumMap: loadJson("stadium-map.json"),
  gates: loadJson("gates.json"),
  seatingZones: loadJson("seating-zones.json"),
  restrooms: loadJson("restrooms.json"),
  transportSchedule: loadJson("transport-schedule.json"),
  parkingLots: loadJson("parking-lots.json"),
  foundItems: loadJson("found-items.json"),
  weatherForecast: loadJson("weather-forecast.json"),
  crowdDensity: loadJson("crowd-density.json"),
  incidentLog: loadJson("incident-log.json"),
  sensors: loadJson("sensors.json")
};

export function getDataSnapshot() {
  return {
    ...state,
    incidentLog: [...state.incidentLog],
    crowdDensity: [...state.crowdDensity]
  };
}

export function appendIncident(incident) {
  state.incidentLog.push({
    id: `INC-${String(state.incidentLog.length + 1).padStart(4, "0")}`,
    timestamp: new Date().toISOString(),
    ...incident
  });
  return state.incidentLog[state.incidentLog.length - 1];
}
