import { describe, expect, test } from "bun:test";

import { createKeySchema } from "@/server/functions/apiKeys";
import { GraphqlRequestError } from "@/server/functions/graphql";
import { createWorkspaceKeySchema } from "@/server/functions/workspaceApiKeys";
import {
  keyCreationErrorMessage,
  keyModeSchema,
  tierIncludesCredits,
} from "./keyMode";

const WORKSPACE_ID = "6f1c2a8e-3b4d-4e5f-8a9b-0c1d2e3f4a5b";

describe("keyModeSchema", () => {
  test("accepts exactly byok and managed", () => {
    expect(keyModeSchema.parse("byok")).toBe("byok");
    expect(keyModeSchema.parse("managed")).toBe("managed");
  });

  test("defaults to byok", () => {
    expect(keyModeSchema.parse(undefined)).toBe("byok");
  });

  test("rejects any other mode", () => {
    for (const mode of ["BYOK", "Managed", "credits", "", null, 1]) {
      expect(keyModeSchema.safeParse(mode).success).toBe(false);
    }
  });
});

describe("create key inputs", () => {
  test("personal keys default to byok and pass managed through", () => {
    expect(createKeySchema.parse({ name: "Prod" })).toEqual({
      name: "Prod",
      mode: "byok",
    });
    expect(createKeySchema.parse({ name: "Prod", mode: "managed" }).mode).toBe(
      "managed",
    );
  });

  test("workspace keys default to byok and pass managed through", () => {
    expect(
      createWorkspaceKeySchema.parse({
        name: "Prod",
        workspaceId: WORKSPACE_ID,
      }).mode,
    ).toBe("byok");
    expect(
      createWorkspaceKeySchema.parse({
        name: "Prod",
        workspaceId: WORKSPACE_ID,
        mode: "managed",
      }).mode,
    ).toBe("managed");
  });

  test("reject an unknown mode at the boundary", () => {
    expect(() =>
      createKeySchema.parse({ name: "Prod", mode: "free" }),
    ).toThrow();
    expect(() =>
      createWorkspaceKeySchema.parse({
        name: "Prod",
        workspaceId: WORKSPACE_ID,
        mode: "system",
      }),
    ).toThrow();
  });
});

describe("tierIncludesCredits", () => {
  test("is true for Pro and Team", () => {
    expect(tierIncludesCredits("Pro")).toBe(true);
    expect(tierIncludesCredits("team")).toBe(true);
  });

  test("is false for Free and an unknown tier", () => {
    expect(tierIncludesCredits("Free")).toBe(false);
    expect(tierIncludesCredits(null)).toBe(false);
    expect(tierIncludesCredits(undefined)).toBe(false);
  });
});

describe("keyCreationErrorMessage", () => {
  test("names the plans when credits are not on the plan", () => {
    const error = new GraphqlRequestError(
      "Credit-billed keys come with Synapse Pro and Team. Upgrade, or create a key that uses your own provider keys",
      "FORBIDDEN",
    );

    expect(keyCreationErrorMessage(error, "managed")).toBe(
      "Keys that use Synapse credits come with Synapse Pro and Team. Upgrade, or create a key that uses your provider keys",
    );
  });

  test("asks to retry when credits can't be checked", () => {
    const error = new GraphqlRequestError(
      "Billing is unavailable right now. Try again in a minute",
      "SERVICE_UNAVAILABLE",
    );

    expect(keyCreationErrorMessage(error, "managed")).toBe(
      "Synapse credits can't be checked right now. Try again in a minute, or create a key that uses your provider keys",
    );
  });

  test("explains a missing workspace role", () => {
    const error = new GraphqlRequestError(
      "Insufficient permissions: requires admin",
      "FORBIDDEN",
    );

    expect(keyCreationErrorMessage(error, "managed")).toBe(
      "Only workspace owners and admins can create keys",
    );
    expect(keyCreationErrorMessage(error, "byok")).toBe(
      "Only workspace owners and admins can create keys",
    );
  });

  test("keeps other API refusals, such as the key limit", () => {
    const error = new GraphqlRequestError(
      "API key limit reached. Upgrade your plan for more keys",
      "QUOTA_EXCEEDED",
    );

    expect(keyCreationErrorMessage(error, "byok")).toBe(
      "API key limit reached. Upgrade your plan for more keys",
    );
  });

  test("hides request failures behind a generic retry", () => {
    expect(
      keyCreationErrorMessage(
        new GraphqlRequestError("GraphQL request failed: 502"),
        "managed",
      ),
    ).toBe("The key could not be created. Try again in a minute");
    expect(keyCreationErrorMessage(new TypeError("fetch failed"), "byok")).toBe(
      "The key could not be created. Try again in a minute",
    );
    expect(keyCreationErrorMessage(undefined, "byok")).toBe(
      "The key could not be created. Try again in a minute",
    );
  });
});
