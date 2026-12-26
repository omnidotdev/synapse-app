import { describe, expect, spyOn, test } from "bun:test";

import * as TanStackRouter from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";

spyOn(TanStackRouter, "useRouteContext").mockReturnValue({
  auth: { user: { identityProviderId: "user-123" } },
});

const { default: KeyModeField } = await import("./KeyModeField");

const HUB = "https://account.omni.dev";

const renderField = (creditsIncluded: boolean) =>
  render(
    <KeyModeField
      value="byok"
      onChange={() => {}}
      creditsIncluded={creditsIncluded}
      workspaceSlug="acme"
      returnPath="/@acme/~/keys"
      accountUrl={HUB}
    />,
  );

const params = (href: string | null) =>
  Object.fromEntries(new URL(href ?? "").searchParams);

describe("KeyModeField", () => {
  test("on Pro or Team, links to buying the workspace's credits", () => {
    renderField(true);

    const buy = screen.getByRole("link", { name: "Buy credits" });
    expect(params(buy.getAttribute("href"))).toMatchObject({
      product: "synapse",
      workspace: "acme",
      login_hint: "user-123",
    });
    expect(screen.queryByRole("link", { name: "Upgrade to Pro" })).toBeNull();
  });

  test("on Free, upgrades the workspace on the account hub and returns to its keys", () => {
    renderField(false);

    const upgrade = screen.getByRole("link", { name: "Upgrade to Pro" });
    expect(params(upgrade.getAttribute("href"))).toMatchObject({
      product: "synapse",
      plan: "pro",
      workspace: "acme",
    });
    expect(params(upgrade.getAttribute("href")).return).toEndWith(
      "/@acme/~/keys",
    );
    expect(screen.queryByRole("link", { name: "Buy credits" })).toBeNull();
  });
});
