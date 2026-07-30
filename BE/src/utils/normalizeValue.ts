export default function normalizeValue(value: unknown): unknown {
  if (value === undefined) {
    return null;
  }

  if (typeof value === "object" && value !== null && !(value instanceof Date)) {
    return JSON.stringify(value);
  }

  return value;
}
