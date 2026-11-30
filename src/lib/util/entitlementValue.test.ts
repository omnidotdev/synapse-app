import { describe, expect, it } from "bun:test";

import { isFlagOn, readNumericValue } from "./entitlementValue";

describe("readNumericValue", () => {
  it("reads JSON numbers", () => {
    expect(readNumericValue(25)).toBe(25);
    expect(readNumericValue(0)).toBe(0);
    expect(readNumericValue(-1)).toBe(-1);
  });

  it("reads numeric strings, quoted or not", () => {
    expect(readNumericValue("25")).toBe(25);
    expect(readNumericValue('"25"')).toBe(25);
    expect(readNumericValue("0")).toBe(0);
  });

  it("returns null for absent, boolean, or unparseable values", () => {
    expect(readNumericValue(null)).toBeNull();
    expect(readNumericValue(undefined)).toBeNull();
    expect(readNumericValue(true)).toBeNull();
    expect(readNumericValue("")).toBeNull();
    expect(readNumericValue("pro")).toBeNull();
    expect(readNumericValue(Number.NaN)).toBeNull();
  });
});

describe("isFlagOn", () => {
  it("is on for 1, true, and their string forms", () => {
    expect(isFlagOn(1)).toBe(true);
    expect(isFlagOn(true)).toBe(true);
    expect(isFlagOn("1")).toBe(true);
    expect(isFlagOn("true")).toBe(true);
    expect(isFlagOn('"1"')).toBe(true);
  });

  it("is off for 0, false, absent, or anything else", () => {
    expect(isFlagOn(0)).toBe(false);
    expect(isFlagOn(false)).toBe(false);
    expect(isFlagOn("0")).toBe(false);
    expect(isFlagOn(null)).toBe(false);
    expect(isFlagOn(undefined)).toBe(false);
    expect(isFlagOn(2)).toBe(false);
    expect(isFlagOn("yes")).toBe(false);
  });
});
