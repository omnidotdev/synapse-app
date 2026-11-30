import { readNumericValue } from "./entitlementValue";

import type { EntitlementsResponse } from "@omnidotdev/providers/billing";

/** Free tier API key limit, the fallback when no usable limit is present */
const FREE_TIER_MAX_API_KEYS = 3;

/**
 * Extract max_api_keys limit from entitlements.
 * Returns null for unlimited (-1), a number for capped (an explicit 0 included),
 * and defaults to 3 (free tier) when the value is absent or unparseable.
 */
const getMaxApiKeys = (
  entitlements: EntitlementsResponse | null,
): number | null => {
  if (!entitlements) return FREE_TIER_MAX_API_KEYS;

  const entry = entitlements.entitlements?.find(
    (e) => e.featureKey === "max_api_keys",
  );

  const limit = readNumericValue(entry?.value);

  if (limit === -1) return null;

  // Absent, negative, or fractional values are not a usable limit
  if (limit === null || limit < 0 || !Number.isInteger(limit))
    return FREE_TIER_MAX_API_KEYS;

  return limit;
};

export default getMaxApiKeys;
