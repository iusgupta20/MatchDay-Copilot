export function sanitizeInput(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
}

export function sanitizeContext(value, depth = 0) {
  if (depth > 4) {
    return {};
  }

  if (typeof value === "string") {
    return sanitizeInput(value).slice(0, 180);
  }

  if (typeof value === "number" || typeof value === "boolean" || value === null) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.slice(0, 12).map((item) => sanitizeContext(item, depth + 1));
  }

  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .slice(0, 20)
        .map(([key, nested]) => [sanitizeInput(String(key)).slice(0, 32), sanitizeContext(nested, depth + 1)])
    );
  }

  return undefined;
}
