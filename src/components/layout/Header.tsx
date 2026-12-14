import { MenuRootProvider, useMenu } from "@ark-ui/react";
import { safeReturnPath } from "@omnidotdev/providers/react";
import {
  AvatarFallback,
  AvatarImage,
  AvatarRoot,
} from "@omnidotdev/thornberry/avatar";
import { Button } from "@omnidotdev/thornberry/button";
import { LogoLockup } from "@omnidotdev/thornberry/logo-lockup";
import {
  MenuContent,
  MenuItem,
  MenuItemGroup,
  MenuItemGroupLabel,
  MenuItemText,
  MenuPositioner,
  MenuSeparator,
  MenuTrigger,
} from "@omnidotdev/thornberry/menu";
import {
  SheetBackdrop,
  SheetContent,
  SheetPortal,
  SheetPositioner,
  SheetRoot,
  SheetTitle,
} from "@omnidotdev/thornberry/sheet";
import { useMutation } from "@tanstack/react-query";
import {
  useLocation,
  useRouteContext,
  useSearch,
} from "@tanstack/react-router";
import {
  BarChart3Icon,
  CreditCardIcon,
  KeyIcon,
  LayoutDashboardIcon,
  MenuIcon,
  SettingsIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import { InternalLink } from "@/components/core";
import { ThemeToggle } from "@/components/layout";
import authClient from "@/lib/auth/authClient";
import signOut from "@/lib/auth/signOut";
import app from "@/lib/config/app.config";

/**
 * Layout header.
 */
const Header = () => {
  const { auth } = useRouteContext({ strict: false });
  const location = useLocation();
  const search = useSearch({ strict: false }) as { redirect?: unknown };

  // Only treat user as authenticated if fully provisioned (has identityProviderId).
  // A session without identityProviderId is a zombie session (OAuth cookie exists
  // but user is not provisioned in the app DB or token enrichment failed)
  const isAuthenticated = !!auth?.user?.identityProviderId;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close the drawer when the window widens to the desktop header, so its
  // page scroll lock never outlives the drawer it belongs to
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 40rem)");
    const onChange = () => desktop.matches && setMobileMenuOpen(false);
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, []);

  const isDashboardRoute = location.pathname.startsWith("/dashboard");

  const accountMenu = useMenu();

  const { mutateAsync: signIn, isPending: isSignInPending } = useMutation({
    mutationFn: async () =>
      await authClient.signIn.social({
        provider: "omni",
        // return to the page asked for, when the page carries one
        callbackURL: safeReturnPath(search.redirect) ?? location.pathname,
        disableRedirect: false,
      }),
  });

  const handleSignOut = async () => {
    accountMenu.api.setOpen(false);
    await signOut();
  };

  return (
    <>
      <header className="fixed top-0 z-50 w-full border-border border-b bg-background/90 backdrop-blur-lg">
        <div className="mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Left: logo + nav links */}
            <div className="flex items-center gap-2">
              <InternalLink
                to="/"
                variant="unstyled"
                className="-ml-4 min-h-11 items-center"
              >
                {/* Mark defaults to the synced catalog logo at /brand/mark.svg (`bun brand:sync`) */}
                <LogoLockup
                  name={app.name}
                  nameClassName="font-bold text-xl tracking-tight"
                />
              </InternalLink>

              <span className="hidden select-none rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 font-medium text-primary text-xs sm:inline-flex dark:text-primary-300">
                Early Access
              </span>

              <InternalLink
                to="/pricing"
                variant="ghost"
                className="hidden sm:inline-flex"
              >
                Pricing
              </InternalLink>

              {isAuthenticated && (
                <InternalLink
                  to="/dashboard"
                  variant="ghost"
                  className="hidden sm:inline-flex"
                >
                  Dashboard
                </InternalLink>
              )}
            </div>

            {/* Right: desktop controls + mobile hamburger */}
            <div className="flex items-center gap-4">
              <div className="hidden items-center gap-4 sm:flex">
                <ThemeToggle />

                {isAuthenticated ? (
                  <MenuRootProvider value={accountMenu}>
                    <MenuTrigger
                      aria-label="Account menu"
                      className="avatar-glow cursor-pointer rounded-full"
                    >
                      <AvatarRoot>
                        {auth.user.image && (
                          <AvatarImage src={auth.user.image as string} />
                        )}
                        <AvatarFallback>
                          {((auth.user.name as string) ?? "?").charAt(0)}
                        </AvatarFallback>
                      </AvatarRoot>
                    </MenuTrigger>

                    <MenuPositioner>
                      <MenuContent className="min-w-48">
                        <MenuItemGroup>
                          <MenuItemGroupLabel>My Account</MenuItemGroupLabel>

                          <MenuItem value="dashboard" asChild>
                            <InternalLink
                              to="/dashboard"
                              variant="unstyled"
                              className="justify-start"
                            >
                              <MenuItemText>Dashboard</MenuItemText>
                            </InternalLink>
                          </MenuItem>

                          <MenuItem value="profile" asChild>
                            <InternalLink
                              to="/profile"
                              variant="unstyled"
                              className="justify-start"
                            >
                              <MenuItemText>Profile</MenuItemText>
                            </InternalLink>
                          </MenuItem>
                        </MenuItemGroup>

                        <MenuSeparator />

                        <MenuItem
                          value="signOut"
                          className="text-destructive hover:bg-destructive/10 focus:bg-destructive/10 focus:text-destructive"
                          onClick={handleSignOut}
                        >
                          <MenuItemText>Sign Out</MenuItemText>
                        </MenuItem>
                      </MenuContent>
                    </MenuPositioner>
                  </MenuRootProvider>
                ) : (
                  <Button onClick={() => signIn()} disabled={isSignInPending}>
                    Sign In
                  </Button>
                )}
              </div>

              {/* Mobile hamburger */}
              <button
                type="button"
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md p-2 text-foreground hover:bg-accent sm:hidden"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
              >
                {mobileMenuOpen ? (
                  <XIcon className="size-5" />
                ) : (
                  <MenuIcon className="size-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile sidebar: the shared sheet portals to the body, locks the page
          behind it, and scrolls its own content on a short screen */}
      <SheetRoot
        open={mobileMenuOpen}
        onOpenChange={({ open }) => setMobileMenuOpen(open)}
      >
        <SheetPortal>
          <SheetBackdrop className="bg-black/50 backdrop-blur-none sm:hidden" />
          <SheetPositioner>
            <SheetContent
              side="right"
              className="flex w-72 flex-col border-border bg-background shadow-xl sm:hidden"
            >
              {/* Sidebar header */}
              <div className="flex h-16 items-center justify-between border-border border-b px-4">
                <SheetTitle className="font-semibold text-sm">
                  {app.name}
                </SheetTitle>
                <button
                  type="button"
                  aria-label="Close menu"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <XIcon className="size-5" />
                </button>
              </div>

              {/* Nav links */}
              <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
                <InternalLink
                  to="/pricing"
                  variant="ghost"
                  className="min-h-[44px] justify-start"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Pricing
                </InternalLink>

                {isAuthenticated && (
                  <InternalLink
                    to="/dashboard"
                    variant="ghost"
                    className="min-h-[44px] justify-start"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Dashboard
                  </InternalLink>
                )}

                {isAuthenticated && isDashboardRoute && (
                  <div className="ml-2 flex flex-col gap-1 border-border border-l pl-3">
                    <InternalLink
                      to="/dashboard"
                      variant="ghost"
                      className="min-h-[44px] justify-start gap-2 text-sm"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <LayoutDashboardIcon className="size-4" />
                      Overview
                    </InternalLink>
                    <InternalLink
                      to="/dashboard/keys"
                      variant="ghost"
                      className="min-h-[44px] justify-start gap-2 text-sm"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <KeyIcon className="size-4" />
                      Keys
                    </InternalLink>
                    <InternalLink
                      to="/dashboard/usage"
                      variant="ghost"
                      className="min-h-[44px] justify-start gap-2 text-sm"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <BarChart3Icon className="size-4" />
                      Usage
                    </InternalLink>
                    <InternalLink
                      to="/dashboard/billing"
                      variant="ghost"
                      className="min-h-[44px] justify-start gap-2 text-sm"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <CreditCardIcon className="size-4" />
                      Billing
                    </InternalLink>
                    <InternalLink
                      to="/dashboard/settings"
                      variant="ghost"
                      className="min-h-[44px] justify-start gap-2 text-sm"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <SettingsIcon className="size-4" />
                      Settings
                    </InternalLink>
                  </div>
                )}

                {isAuthenticated && (
                  <InternalLink
                    to="/profile"
                    variant="ghost"
                    className="min-h-[44px] justify-start"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Profile
                  </InternalLink>
                )}
              </nav>

              {/* Footer */}
              <div className="flex items-center justify-between border-border border-t px-4 py-3">
                <ThemeToggle />

                {isAuthenticated ? (
                  <Button
                    variant="destructive"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleSignOut();
                    }}
                  >
                    Sign Out
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      signIn();
                    }}
                    disabled={isSignInPending}
                  >
                    Sign In
                  </Button>
                )}
              </div>
            </SheetContent>
          </SheetPositioner>
        </SheetPortal>
      </SheetRoot>
    </>
  );
};

export default Header;
