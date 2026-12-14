import {
  SessionRecoveryNotice,
  useIdentitySync,
} from "@omnidotdev/providers/react";
import { buttonVariants } from "@omnidotdev/thornberry/button";
import { useQueryClient } from "@tanstack/react-query";
import {
  Outlet,
  createFileRoute,
  redirect,
  useRouteContext,
  useRouter,
} from "@tanstack/react-router";

import { followSignOut, followSwitch } from "@/lib/auth/followIdentity";
import { WorkspaceProvider } from "@/lib/context/workspace.context";
import { EventsProvider } from "@/providers/EventsProvider";
import { signOutLocal } from "@/server/functions/auth";

import type { Workspace } from "@/lib/context/workspace.context";

// Noop provider for client-side (main @omnidotdev/providers entry requires Node.js)
const eventsProvider = {
  async emit() {
    return {
      eventId: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
    };
  },
};

export const Route = createFileRoute("/_app")({
  beforeLoad: async ({ context: { auth }, location }) => {
    // keep the page asked for (an email link, say) through sign-in
    if (!auth) {
      throw redirect({
        to: "/pricing",
        search: { signin: true, redirect: location.href },
      });
    }

    // Clear zombie sessions where OAuth cookie exists but user is not
    // provisioned (identityProviderId missing from token enrichment)
    if (!auth.user?.identityProviderId) {
      await signOutLocal();
      throw redirect({
        to: "/pricing",
        search: { signin: true, redirect: location.href },
      });
    }
  },
  component: AuthLayout,
});

/**
 * Auth layout.
 */
function AuthLayout() {
  const { organizations } = useRouteContext({ strict: false }) as {
    organizations?: Workspace[];
  };
  const { auth, authBaseUrl, authStatus, idpSessionHash } =
    Route.useRouteContext();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Stay signed in as the same account as Omni (follow a switch or sign-out
  // made in another app), and restore a sign-in Omni ended, once across every
  // tab so tabs never race each other's sign-in
  const { recovery, signInAgain } = useIdentitySync({
    authBaseUrl,
    subject: auth?.user?.identityProviderId,
    authStatus,
    idpSessionHash,
    onSignedOut: followSignOut,
    onSwitched: followSwitch,
    // The root reuses a cached session, so drop it to load the session again
    recheck: () => {
      queryClient.removeQueries({ queryKey: ["session"] });
      return router.invalidate();
    },
  });

  return (
    <WorkspaceProvider workspaces={organizations ?? []}>
      <EventsProvider provider={eventsProvider}>
        {recovery === "idle" ? (
          <Outlet />
        ) : (
          // A sign-in that ended shows a short wait while it is restored, or
          // a "Sign in again" prompt, never empty pages
          <SessionRecoveryNotice
            recovery={recovery}
            onSignIn={signInAgain}
            className="container mx-auto flex flex-col items-center gap-3 px-4 py-24 text-center"
            titleClassName="text-xl font-semibold"
            textClassName="text-muted-foreground text-sm"
            buttonClassName={buttonVariants({ className: "mt-2" })}
          />
        )}
      </EventsProvider>
    </WorkspaceProvider>
  );
}
