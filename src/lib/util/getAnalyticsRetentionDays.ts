import { readNumericValue } from "./entitlementValue";

import type { EntitlementsResponse } from "@omnidotdev/providers/billing";

/** Default retention for free tier */
const FREE_TIER_RETENTION = 7;

/** Retention shown for an unlimited (-1) entitlement */
const UNLIMITED_RETENTION = 365;

/**
 * Extract analytics_retention_days from entitlements.
 * Defaults to 7 (free tier) when absent or unparseable; an explicit 0 is kept.
 */
const getAnalyticsRetentionDays = (
  entitlements: EntitlementsResponse | null | undefined,
): number => {
  if (!entitlements) return FREE_TIER_RETENTION;

  const entry = entitlements.entitlements?.find(
    (e) => e.featureKey === "analytics_retention_days",
  );

  const days = readNumericValue(entry?.value);

  // -1 means unlimited; treat as 365 for UI purposes
  if (days === -1) return UNLIMITED_RETENTION;

  if (days === null || days < 0) return FREE_TIER_RETENTION;

  return Math.floor(days);
};

export default getAnalyticsRetentionDays;
