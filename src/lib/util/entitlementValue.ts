import type { EntitlementValue } from "@omnidotdev/providers/billing";

/** Strip JSONB quoting from a string entitlement value (`"25"` -> `25`) */
const unquote = (value: string) => value.replace(/^"|"$/g, "");

/**
 * Read an entitlement value as a number. Aether sends limits as JSON numbers; a
 * numeric string (quoted or not) is read the same way. Returns null when the
 * value is absent, boolean, or unparseable, so callers fall back explicitly
 * and garbage never reads as unlimited
 */
const readNumericValue = (
  value: EntitlementValue | undefined,
): number | null => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;

  if (typeof value === "string") {
    const trimmed = unquote(value).trim();
    if (trimmed === "") return null;

    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
};

/**
 * Whether a flag entitlement is on. Aether sends flags as JSON numbers (`1` on,
 * `0` off); `true`, `"1"` and `"true"` also read as on, anything else as off
 */
const isFlagOn = (value: EntitlementValue | undefined): boolean => {
  if (value === true || value === 1) return true;

  if (typeof value === "string") {
    const normalized = unquote(value).trim().toLowerCase();
    return normalized === "1" || normalized === "true";
  }

  return false;
};

export { isFlagOn, readNumericValue, unquote };
