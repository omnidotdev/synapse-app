import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from "bun:test";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as TanStackRouter from "@tanstack/react-router";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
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
  {
    id: "key-2",
    name: "Credits Key",
    keyHint: "def2",
    mode: "managed",
    createdAt: "2026-03-02T00:00:00Z",
    lastUsedAt: null,
    linkedProviders: [],
  },
];

// Swapped per test to hold the provider keys request open
let providerKeysResponse: () => Promise<unknown[]> = () => Promise.resolve([]);

// Swapped per test to make key creation fail
let createApiKeyResponse: () => Promise<unknown> = () =>
  Promise.resolve({ rawKey: "synapse_test_key_123" });
const createApiKey = mock((_input: unknown) => createApiKeyResponse());

const toastError = mock((_message: string) => {});

mock.module("sonner", () => ({
  toast: Object.assign(
    mock(() => {}),
    { error: toastError },
  ),
}));

mock.module("@/server/functions/apiKeys", () => ({
  listApiKeys: mock(() => Promise.resolve(mockKeys)),
  createApiKey,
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

// Mock loader data with unlimited keys entitlement, on the given plan
const withTier = (tier: string) => ({
  entitlements: {
    entitlements: [
      { featureKey: "max_api_keys", value: '"-1"' },
      { featureKey: "tier", value: `"${tier}"` },
    ],
  },
  workspaceSlug: "ada",
});
const unlimitedKeys = withTier("free");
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
      // Credit-billed keys count toward the limit like any other
      expect(await screen.findByText("2/3 keys")).toBeDefined();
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
  test("labels each key with how it pays for requests", async () => {
    renderKeysPage();

    const byokRow = (await screen.findByText("Production Key")).closest("tr");
    const creditsRow = screen.getByText("Credits Key").closest("tr");

    expect(
      within(byokRow as HTMLElement).getByText("Provider keys"),
    ).toBeDefined();
    expect(
      within(creditsRow as HTMLElement).getByText("Credits"),
    ).toBeDefined();
  });
});

describe("CreateKeyForm", () => {
  // The form's Settings and pricing links render without a router
  let link: ReturnType<typeof spyOn>;

  beforeEach(() => {
    link = spyOn(TanStackRouter, "Link").mockImplementation((({
      children,
      to,
    }: {
      children: React.ReactNode;
      to: string;
    }) => <a href={to}>{children}</a>) as never);
  });

  afterEach(() => link.mockRestore());

  const openForm = async () => {
    renderKeysPage();
    fireEvent.click(await screen.findByRole("button", { name: /create key/i }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Agent" },
    });
  };

  // The radio group commits a pick asynchronously, so wait for its option
  const pickCredits = async () => {
    const credits = screen.getByRole("radio", { name: "Synapse credits" });
    fireEvent.click(credits);
    await waitFor(() =>
      expect(credits.closest("label")?.getAttribute("data-state")).toBe(
        "checked",
      ),
    );
  };

  test("defaults to the provider keys option", async () => {
    await openForm();

    expect(
      (
        screen.getByRole("radio", {
          name: "Your provider keys",
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);
  });

  test("on Free, offers credits disabled with the Pro label and an upgrade", async () => {
    await openForm();

    const credits = screen.getByRole("radio", { name: "Synapse credits" });
    expect((credits as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByText("Pro")).toBeDefined();
    expect(screen.getByText(/With Pro or Team/)).toBeDefined();
    // Without an account hub configured, the upgrade opens pricing
    expect(
      screen.getByRole("link", { name: "Upgrade to Pro" }).getAttribute("href"),
    ).toBe("/pricing");
    expect(screen.queryByRole("link", { name: "Buy credits" })).toBeNull();
  });

  test("creates a byok key by default", async () => {
    createApiKey.mockClear();
    await openForm();

    fireEvent.click(screen.getAllByRole("button", { name: /create key/i })[0]);

    await waitFor(() =>
      expect(createApiKey).toHaveBeenCalledWith({
        data: { name: "Agent", mode: "byok" },
      }),
    );
  });

  test("on Pro, creates a key that uses Synapse credits", async () => {
    createApiKey.mockClear();
    loaderData.mockReturnValue(withTier("pro"));

    try {
      await openForm();

      const credits = screen.getByRole("radio", { name: "Synapse credits" });
      expect((credits as HTMLInputElement).disabled).toBe(false);
      expect(screen.queryByText("Pro")).toBeNull();
      expect(screen.queryByRole("link", { name: "Upgrade to Pro" })).toBeNull();

      await pickCredits();
      fireEvent.click(
        screen.getAllByRole("button", { name: /create key/i })[0],
      );

      await waitFor(() =>
        expect(createApiKey).toHaveBeenCalledWith({
          data: { name: "Agent", mode: "managed" },
        }),
      );
    } finally {
      loaderData.mockReturnValue(unlimitedKeys);
    }
  });

  test("shows the reason a key can't be created", async () => {
    toastError.mockClear();
    loaderData.mockReturnValue(withTier("team"));
    createApiKeyResponse = () =>
      Promise.reject(
        new Error(
          "Synapse credits can't be checked right now. Try again in a minute, or create a key that uses your provider keys",
        ),
      );

    try {
      await openForm();
      await pickCredits();
      fireEvent.click(
        screen.getAllByRole("button", { name: /create key/i })[0],
      );

      await waitFor(() =>
        expect(toastError).toHaveBeenCalledWith(
          "Synapse credits can't be checked right now. Try again in a minute, or create a key that uses your provider keys",
        ),
      );
    } finally {
      loaderData.mockReturnValue(unlimitedKeys);
      createApiKeyResponse = () =>
        Promise.resolve({ rawKey: "synapse_test_key_123" });
    }
  });
});
