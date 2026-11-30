import { describe, expect, it } from "bun:test";

import getTierFromEntitlements from "./getTierFromEntitlements";

import type {
  EntitlementValue,
  EntitlementsResponse,
} from "@omnidotdev/providers/billing";

/** Build an entitlements response with one `tier` row holding any wire value */
const withTier = (value: EntitlementValue): EntitlementsResponse => ({
  billingAccountId: "test",
  entityType: "organization",
  entityId: "test",
  entitlementVersion: 1,
  entitlements: [
    {
      id: "test",
      productId: "test",
      featureKey: "tier",
      value,
      source: "test",
      validFrom: "2026-01-01T00:00:00Z",
      validUntil: null,
    },
  ],
});

describe("getTierFromEntitlements", () => {
  it("returns null without entitlements", () => {
    expect(getTierFromEntitlements(null)).toBeNull();
    expect(getTierFromEntitlements(undefined)).toBeNull();
  });

  it("capitalizes a string tier", () => {
    expect(getTierFromEntitlements(withTier("pro"))).toBe("Pro");
  });

  it("strips JSONB quoting", () => {
    expect(getTierFromEntitlements(withTier('"team"'))).toBe("Team");
  });

  it("returns null for a numeric, boolean, null, or empty tier", () => {
    expect(getTierFromEntitlements(withTier(1))).toBeNull();
    expect(getTierFromEntitlements(withTier(true))).toBeNull();
    expect(getTierFromEntitlements(withTier(null))).toBeNull();
    expect(getTierFromEntitlements(withTier('""'))).toBeNull();
  });
});
