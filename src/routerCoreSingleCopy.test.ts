import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Regression guard: two copies of `@tanstack/router-core` let the server render
// with one and the client hydrate with the other. Versions disagree on how SSR
// match ids are encoded, so the client treats the root match as pending, renders
// a Suspense boundary the server never sent, and every page throws React error
// #418. The `overrides` pin in package.json keeps a single copy
const lock = readFileSync(join(import.meta.dir, "..", "bun.lock"), "utf8");

describe("@tanstack/router-core", () => {
  test("resolves to a single version", () => {
    const pattern = /"@tanstack\/router-core@([^"]+)"/g;
    const versions = new Set([...lock.matchAll(pattern)].map((m) => m[1]));

    expect([...versions]).toHaveLength(1);
  });
});
