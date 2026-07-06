export function sanitizeInput(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
}
