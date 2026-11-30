import { describe, expect, it } from "bun:test";

import getMaxApiKeys from "./getMaxApiKeys";

import type {
  EntitlementValue,
  EntitlementsResponse,
} from "@omnidotdev/providers/billing";

/** Build a minimal entitlements response for testing */
const mockEntitlements = (
  entitlements: Array<{ featureKey: string; value: EntitlementValue }>,
): EntitlementsResponse => ({
  billingAccountId: "test",
  entityType: "user",
  entityId: "test",
  entitlementVersion: 1,
  entitlements: entitlements.map((e) => ({
    id: "test",
    productId: "test",
    source: "test",
    validFrom: new Date().toISOString(),
    validUntil: null,
    ...e,
  })),
});

describe("getMaxApiKeys", () => {
  it("returns 3 when entitlements is null", () => {
    expect(getMaxApiKeys(null)).toBe(3);
  });

  it("returns 3 when no max_api_keys entitlement exists", () => {
    expect(getMaxApiKeys(mockEntitlements([]))).toBe(3);
  });

  it("returns null for unlimited (-1)", () => {
    expect(
      getMaxApiKeys(
        mockEntitlements([{ featureKey: "max_api_keys", value: "-1" }]),
      ),
    ).toBeNull();
  });

  it("parses string value", () => {
    expect(
      getMaxApiKeys(
        mockEntitlements([{ featureKey: "max_api_keys", value: "25" }]),
      ),
    ).toBe(25);
  });

  it("handles quoted string value", () => {
    expect(
      getMaxApiKeys(
        mockEntitlements([{ featureKey: "max_api_keys", value: '"25"' }]),
      ),
    ).toBe(25);
  });

  const withValue = (value: EntitlementValue) =>
    getMaxApiKeys(mockEntitlements([{ featureKey: "max_api_keys", value }]));

  it("reads a JSON number limit", () => {
    expect(withValue(25)).toBe(25);
  });

  it("returns null for a numeric unlimited (-1)", () => {
    expect(withValue(-1)).toBeNull();
  });

  it("enforces an explicit numeric 0", () => {
    expect(withValue(0)).toBe(0);
    expect(withValue("0")).toBe(0);
  });

  it("falls back to 3 for absent, boolean, or unparseable values", () => {
    expect(withValue(null)).toBe(3);
    expect(withValue(true)).toBe(3);
    expect(withValue("unlimited")).toBe(3);
    expect(withValue("")).toBe(3);
    expect(withValue(-5)).toBe(3);
    expect(withValue(2.5)).toBe(3);
  });
});
