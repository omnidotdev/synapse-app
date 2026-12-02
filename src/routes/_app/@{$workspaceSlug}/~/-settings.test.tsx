import { describe, expect, mock, spyOn, test } from "bun:test";

import { cleanup, render, screen } from "@testing-library/react";

mock.module("@/lib/config/env.config", () => ({
  ACCOUNT_URL: "https://account.test",
}));

// Import after mocking
const { Route } = await import("./settings");

spyOn(Route, "useParams").mockReturnValue({ workspaceSlug: "acme" });

const SettingsPage = Route.options.component as NonNullable<
  typeof Route.options.component
>;

describe("WorkspaceSettingsPage", () => {
  // Regression: the page renamed and deleted workspaces by calling Gatekeeper
  // at `/api/auth/organization/*`, which does not exist (404), so both always
  // failed. The account hub owns workspace lifecycle, so the page links there
  test("links to the workspace on the Omni account hub", () => {
    cleanup();
    render(<SettingsPage />);

    const link = screen.getByRole("link", {
      name: /manage workspace in omni/i,
    });
    expect(link.getAttribute("href")).toBe("https://account.test/@acme");
  });

  test("offers no in-app rename or delete", () => {
    cleanup();
    render(<SettingsPage />);

    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: /delete/i })).toBeNull();
  });
});
