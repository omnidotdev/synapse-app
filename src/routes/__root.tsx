import { useSessionRefresh } from "@omnidotdev/providers/react";
import { AppUpdateNotice } from "@omnidotdev/thornberry/app-update";
import { TanStackDevtools } from "@tanstack/react-devtools";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { useEffect, useRef } from "react";
import { Toaster } from "sonner";

import {
  CommandPalette,
  DefaultCatchBoundary,
  Footer,
  Header,
  NotFound,
} from "@/components/layout";
import app from "@/lib/config/app.config";
import { isDevEnv } from "@/lib/config/env.config";
import appCss from "@/lib/styles/globals.css?url";
import createMetaTags from "@/lib/util/createMetaTags";
import unregisterServiceWorkers from "@/lib/util/unregisterServiceWorkers";
import ThemeProvider from "@/providers/ThemeProvider";
import { fetchSession } from "@/server/functions/auth";
import { getThemeServerFn } from "@/server/functions/theme";

import type { AuthStatus, OrganizationClaim } from "@omnidotdev/providers/auth";
import type { QueryClient } from "@tanstack/react-query";
import type { PropsWithChildren } from "react";
import type { ClientSession } from "@/lib/auth/clientSession";

/** Stable query key for session data */
const SESSION_QUERY_KEY = ["session"] as const;

/** Cache session for 2 minutes to avoid refetching on every navigation */
const SESSION_STALE_TIME = 2 * 60 * 1000;

/**
 * Root route.
 */
export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
  auth: ClientSession | null;
  organizations: OrganizationClaim[];
  authDegraded: boolean;
  /** How the identity provider judges the sign-in (see `useIdentitySync`) */
  authStatus?: AuthStatus;
  /** Fingerprint of the identity provider session the sign-in belongs to */
  idpSessionHash?: string;
}>()({
  beforeLoad: async ({ context: { queryClient } }) => {
    try {
      // Use ensureQueryData so client-side navigations reuse the cached
      // session instead of re-fetching on every route change. This prevents
      // a race where a transient fetch failure returns auth:null and the
      // _app guard redirects the user away from protected routes.
      const {
        session,
        organizations,
        authDegraded,
        authStatus,
        idpSessionHash,
        authBaseUrl,
      } = await queryClient.ensureQueryData({
        queryKey: SESSION_QUERY_KEY,
        queryFn: () => fetchSession(),
        staleTime: SESSION_STALE_TIME,
      });

      return {
        auth: session,
        organizations,
        authDegraded,
        authStatus,
        idpSessionHash,
        authBaseUrl,
      };
    } catch {
      // Gracefully degrade so public pages (landing, pricing) still render
      // when the auth service is unreachable or misconfigured
      return {
        auth: null,
        organizations: [],
        authDegraded: false,
        authStatus: undefined,
        idpSessionHash: undefined,
        authBaseUrl: undefined,
      };
    }
  },
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        name: "theme-color",
        content: app.pwa.themeColor,
      },
      {
        name: "apple-mobile-web-app-capable",
        content: "yes",
      },
      {
        name: "apple-mobile-web-app-status-bar-style",
        content: "default",
      },
      {
        name: "apple-mobile-web-app-title",
        content: app.name,
      },
      {
        name: "mobile-web-app-capable",
        content: "yes",
      },
      {
        name: "msapplication-TileColor",
        content: app.pwa.themeColor,
      },
      ...createMetaTags(),
    ],
    links: [
      { rel: "canonical", href: app.url },
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "manifest",
        href: "/manifest.json",
      },
      // Icons come from the synced catalog brand kit (`bun brand:sync`)
      {
        rel: "icon",
        type: "image/svg+xml",
        href: "/brand/mark.svg",
      },
      // .ico fallback for surfaces that don't read SVG favicons (link previews, iMessage)
      {
        rel: "icon",
        href: "/brand/favicon.ico",
        sizes: "any",
      },
      {
        rel: "apple-touch-icon",
        href: "/brand/apple-touch-icon.png",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: app.name,
          url: app.url,
          description: app.description,
        }),
      },
    ],
  }),
  loader: () => getThemeServerFn(),
  errorComponent: DefaultCatchBoundary,
  // Render 404s in-shell: a thrown `notFound()` renders here inside RootDocument
  // (globals + layout), not as a bare unstyled page. Pairs with the router's
  // `defaultNotFoundComponent` for unmatched routes.
  notFoundComponent: () => <NotFound />,
  component: RootComponent,
});

function RootComponent() {
  // Keep the OAuth access token fresh while the user is idle
  useSessionRefresh(fetchSession);

  // Drop all cached queries when the authenticated identity changes within the
  // same client, so one user never sees another's cached keys/usage data (query
  // keys like ["apiKeys"] are not user-scoped).
  const { queryClient, auth } = Route.useRouteContext();
  const currentUserId = auth?.user?.id ?? null;
  const prevUserId = useRef(currentUserId);
  useEffect(() => {
    if (prevUserId.current !== null && prevUserId.current !== currentUserId) {
      queryClient.clear();
    }
    prevUserId.current = currentUserId;
  }, [currentUserId, queryClient]);

  return (
    <RootDocument>
      <Outlet />
    </RootDocument>
  );
}

/**
 * Root document.
 */
function RootDocument({ children }: PropsWithChildren) {
  const theme = Route.useLoaderData();

  // Evict any service worker left over from when this app shipped one
  useEffect(() => {
    unregisterServiceWorkers();
  }, []);

  return (
    <html suppressHydrationWarning lang="en" className={theme}>
      <head>
        <HeadContent />
      </head>

      <body>
        <ThemeProvider theme={theme}>
          <CommandPalette />
          <Header />

          <div className="relative flex min-h-dvh w-full flex-col gap-0 pl-[calc(100vw-100%)]">
            <main className="mt-16.5 flex-1">{children}</main>

            <Footer />
          </div>

          <Toaster position="top-center" richColors />
          {/* Pick up a new deploy in a tab left open across it */}
          <AppUpdateNotice
            product="Synapse"
            build={import.meta.env.VITE_BUILD_ID}
          />
        </ThemeProvider>

        {isDevEnv && (
          <TanStackDevtools
            plugins={[
              {
                name: "TanStack Router",
                render: <TanStackRouterDevtoolsPanel />,
                defaultOpen: true,
              },
              {
                name: "TanStack Query",
                render: <ReactQueryDevtoolsPanel />,
              },
            ]}
          />
        )}

        <Scripts />
      </body>
    </html>
  );
}

export default RootDocument;
