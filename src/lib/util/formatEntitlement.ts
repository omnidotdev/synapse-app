import { isFlagOn, readNumericValue, unquote } from "./entitlementValue";

import type { EntitlementValue } from "@omnidotdev/providers/billing";

const ACRONYMS = new Set(["api", "stt", "tts", "mcp", "sso", "rbac", "byok"]);

const BOOLEAN_KEYS = new Set([
  "stt_enabled",
  "tts_enabled",
  "image_gen_enabled",
  "embeddings_enabled",
  "smart_routing",
  "api_access",
  "sso_enabled",
  "team_rbac",
  "byok_enabled",
  "managed_keys_enabled",
  "audit_logs",
]);

/**
 * Convert a snake_case feature key to human-readable title case.
 */
const formatFeatureKey = (key: string) =>
  key
    .split("_")
    .map((word) => (ACRONYMS.has(word) ? word.toUpperCase() : capitalize(word)))
    .join(" ");

/**
 * Format an entitlement value for display. Aether sends limits and flags as
 * JSON numbers and the tier as a string, so read the value by type
 */
const formatFeatureValue = (
  key: string,
  value: EntitlementValue | undefined,
) => {
  if (value == null) return "-";

  const num = readNumericValue(value);

  if (num === -1) return "Unlimited";

  if (BOOLEAN_KEYS.has(key)) return isFlagOn(value) ? "Yes" : "No";

  if (typeof value === "string" && key === "tier")
    return capitalize(unquote(value));

  if (num !== null) return num.toLocaleString("en-US");

  if (typeof value === "boolean") return value ? "Yes" : "No";

  return value;
};

/**
 * Entitlement keys left off the billing page: internal limits, and features no
 * plan sells (team roles, single sign-on, audit logs, a model whitelist)
 */
const HIDDEN_KEYS = new Set([
  "team_rbac",
  "requests_per_minute",
  "sso_enabled",
  "audit_logs",
  "models_allowed",
]);

/**
 * Whether an entitlement belongs on the billing page's feature list
 */
const isDisplayedEntitlement = (key: string) => !HIDDEN_KEYS.has(key);

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export { formatFeatureKey, formatFeatureValue, isDisplayedEntitlement };
