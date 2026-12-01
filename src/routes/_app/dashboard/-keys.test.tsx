import { describe, expect, mock, spyOn, test } from "bun:test";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as TanStackRouter from "@tanstack/react-router";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";

// Spy on router hooks
spyOn(TanStackRouter, "useRouteContext").mockReturnValue({ auth: null });

// Mock auth client to avoid URL resolution in test env
mock.module("@/lib/auth/authClient", () => ({
  default: {
    signIn: { oauth2: mock(() => Promise.resolve()) },
  },
}));

// Mock server functions
const mockKeys = [
  {
    id: "key-1",
    name: "Production Key",
    keyHint: "abc1",
    mode: "byok",
    createdAt: "2026-03-01T00:00:00Z",
    lastUsedAt: null,
    linkedProviders: [],
  },
];

// Swapped per test to hold the provider keys request open
let providerKeysResponse: () => Promise<unknown[]> = () => Promise.resolve([]);

mock.module("@/server/functions/apiKeys", () => ({
  listApiKeys: mock(() => Promise.resolve(mockKeys)),
  createApiKey: mock(() => Promise.resolve({ rawKey: "synapse_test_key_123" })),
  revokeApiKey: mock(() => Promise.resolve()),
  linkProviderKey: mock(() => Promise.resolve(true)),
  unlinkProviderKey: mock(() => Promise.resolve(true)),
}));

mock.module("@/server/functions/auth", () => ({
  fetchSession: mock(() => Promise.resolve({ session: null })),
  signOutAndRedirect: mock(() => Promise.resolve()),
  signOutLocal: mock(() => Promise.resolve({ idpLogoutUrl: null })),
  getIdpLogoutUrl: mock(() => null),
}));

mock.module("@/server/functions/entitlements", () => ({
  getEntitlements: mock(() => Promise.resolve(null)),
}));

mock.module("@/server/functions/providerKeys", () => ({
  listProviderKeys: mock(() => providerKeysResponse()),
}));

// Import after mocking
const { Route } = await import("./keys");

// Mock loader data with unlimited keys entitlement
const unlimitedKeys = {
  entitlements: {
    entitlements: [{ featureKey: "max_api_keys", value: '"-1"' }],
  },
};
const loaderData = spyOn(Route, "useLoaderData").mockReturnValue(unlimitedKeys);

const KeysPage = Route.options.component as NonNullable<
  typeof Route.options.component
>;

const renderKeysPage = () => {
  cleanup();

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <KeysPage />
    </QueryClientProvider>,
  );
};

describe("KeysPage", () => {
  test("renders page heading", () => {
    renderKeysPage();

    expect(screen.getByRole("heading", { name: "Keys" })).toBeDefined();
  });

  test("renders create key button", async () => {
    renderKeysPage();

    expect(
      await screen.findByRole("button", { name: /create key/i }),
    ).toBeDefined();
  });

  test("shows the key count only once the keys have loaded", async () => {
    loaderData.mockReturnValue({
      entitlements: {
        entitlements: [{ featureKey: "max_api_keys", value: '"3"' }],
      },
    });

    try {
      renderKeysPage();

      expect(screen.queryByText(/\/3 keys/)).toBeNull();
      expect(screen.queryByRole("button", { name: /create key/i })).toBeNull();
      expect(await screen.findByText("1/3 keys")).toBeDefined();
    } finally {
      loaderData.mockReturnValue(unlimitedKeys);
    }
  });

  test("key detail waits for provider keys before saying none are saved", async () => {
    providerKeysResponse = () => new Promise(() => {});

    try {
      renderKeysPage();

      fireEvent.click(await screen.findByText("Production Key"));

      expect(
        await screen.findByRole("button", { name: "Close" }),
      ).toBeDefined();
      expect(screen.queryByText(/No provider keys saved yet/)).toBeNull();
    } finally {
      providerKeysResponse = () => Promise.resolve([]);
    }
  });

  test("key detail says no provider keys are saved once they load", async () => {
    // The empty message links to Settings; render it without a router
    const link = spyOn(TanStackRouter, "Link").mockImplementation((({
      children,
    }: {
      children: React.ReactNode;
    }) => <a href="/dashboard/settings">{children}</a>) as never);

    try {
      renderKeysPage();

      fireEvent.click(await screen.findByText("Production Key"));

      expect(
        await screen.findByText(/No provider keys saved yet/),
      ).toBeDefined();
    } finally {
      link.mockRestore();
    }
  });

  test("header uses flex-wrap for mobile responsiveness", () => {
    renderKeysPage();

    const heading = screen.getByRole("heading", { name: "Keys" });
    const headerContainer = heading.parentElement?.parentElement;

    expect(headerContainer?.className).toContain("flex-wrap");
    expect(headerContainer?.className).toContain("gap-4");
  });

  test("table container allows horizontal scroll", async () => {
    renderKeysPage();

    // Wait for keys to load
    const keyText = await screen.findByText("Production Key");
    const table = keyText.closest("table");
    const cardRoot = table?.closest("[class*='overflow-x-auto']");

    expect(cardRoot).toBeDefined();
  });

  test("date columns are hidden on mobile breakpoint", async () => {
    renderKeysPage();

    await screen.findByText("Production Key");

    const createdHeader = screen.getByText("Created");
    expect(createdHeader.closest("th")?.className).toContain("hidden");
    expect(createdHeader.closest("th")?.className).toContain("md:table-cell");

    const lastUsedHeader = screen.getByText("Last used");
    expect(lastUsedHeader.closest("th")?.className).toContain("hidden");
    expect(lastUsedHeader.closest("th")?.className).toContain("md:table-cell");
  });

  test("delete button is always visible (not hidden on mobile)", async () => {
    renderKeysPage();

    await screen.findByText("Production Key");

    const rows = screen.getAllByRole("row");
    // First row is header, second is data
    const dataRow = rows[1];
    const deleteButton = within(dataRow as HTMLElement).getByRole("button");

    expect(deleteButton).toBeDefined();
    // Ensure the cell containing delete button does NOT have 'hidden' class
    expect(deleteButton.closest("td")?.className).not.toContain("hidden");
  });
});
