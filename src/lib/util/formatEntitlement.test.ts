import { describe, expect, it } from "bun:test";

import {
  formatFeatureKey,
  formatFeatureValue,
  isDisplayedEntitlement,
} from "./formatEntitlement";

describe("formatFeatureKey", () => {
  it("converts snake_case to title case", () => {
    expect(formatFeatureKey("max_requests_per_month")).toBe(
      "Max Requests Per Month",
    );
  });

  it("handles single word", () => {
    expect(formatFeatureKey("tier")).toBe("Tier");
  });

  it("preserves known acronyms", () => {
    expect(formatFeatureKey("stt_enabled")).toBe("STT Enabled");
    expect(formatFeatureKey("tts_enabled")).toBe("TTS Enabled");
    expect(formatFeatureKey("api_access")).toBe("API Access");
    expect(formatFeatureKey("sso_enabled")).toBe("SSO Enabled");
    expect(formatFeatureKey("team_rbac")).toBe("Team RBAC");
  });
});

describe("formatFeatureValue", () => {
  it("formats -1 as Unlimited", () => {
    expect(formatFeatureValue("models_allowed", "-1")).toBe("Unlimited");
  });

  it("formats boolean 0/1 for _enabled keys", () => {
    expect(formatFeatureValue("stt_enabled", "0")).toBe("No");
    expect(formatFeatureValue("stt_enabled", "1")).toBe("Yes");
    expect(formatFeatureValue("tts_enabled", "0")).toBe("No");
    expect(formatFeatureValue("smart_routing", "1")).toBe("Yes");
  });

  it("formats large numbers with locale separators", () => {
    expect(formatFeatureValue("max_requests_per_month", "1000")).toBe("1,000");
    expect(formatFeatureValue("max_input_tokens_per_month", "400000")).toBe(
      "400,000",
    );
  });

  it("returns tier values as title case", () => {
    expect(formatFeatureValue("tier", "free")).toBe("Free");
    expect(formatFeatureValue("tier", "pro")).toBe("Pro");
  });

  it("passes through non-numeric values", () => {
    expect(formatFeatureValue("custom_field", "hello")).toBe("hello");
  });

  it("handles null and undefined values", () => {
    expect(formatFeatureValue("any_key", null)).toBe("-");
    expect(formatFeatureValue("any_key", undefined)).toBe("-");
  });

  it("handles numeric values (non-string)", () => {
    expect(formatFeatureValue("max_requests_per_month", 1000)).toBe("1,000");
    expect(formatFeatureValue("stt_enabled", 1)).toBe("Yes");
    expect(formatFeatureValue("models_allowed", -1)).toBe("Unlimited");
  });

  it("formats JSON boolean flags", () => {
    expect(formatFeatureValue("stt_enabled", true)).toBe("Yes");
    expect(formatFeatureValue("stt_enabled", false)).toBe("No");
    expect(formatFeatureValue("stt_enabled", "true")).toBe("Yes");
    expect(formatFeatureValue("stt_enabled", 0)).toBe("No");
  });

  it("formats a numeric 0 limit as 0", () => {
    expect(formatFeatureValue("max_api_keys", 0)).toBe("0");
  });

  it("formats a boolean on a non-flag key as Yes/No", () => {
    expect(formatFeatureValue("custom_field", true)).toBe("Yes");
  });

  it("strips JSONB quoting from a tier value", () => {
    expect(formatFeatureValue("tier", '"team"')).toBe("Team");
  });
});

describe("isDisplayedEntitlement", () => {
  it("hides features no plan sells and internal limits", () => {
    for (const key of [
      "team_rbac",
      "requests_per_minute",
      "sso_enabled",
      "audit_logs",
      "models_allowed",
    ])
      expect(isDisplayedEntitlement(key)).toBe(false);
  });

  it("shows sold limits and features", () => {
    expect(isDisplayedEntitlement("max_requests_per_month")).toBe(true);
    expect(isDisplayedEntitlement("smart_routing")).toBe(true);
  });
});
