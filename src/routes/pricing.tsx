import { TabsRootProvider, useTabs } from "@ark-ui/react";
import {
  startSignInOnce,
  validateReturnSearch,
} from "@omnidotdev/providers/react";
import { Button } from "@omnidotdev/thornberry/button";
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardRoot,
  CardTitle,
} from "@omnidotdev/thornberry/card";
import {
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@omnidotdev/thornberry/tabs";
import { useMutation } from "@tanstack/react-query";
import {
  createFileRoute,
  redirect,
  useRouteContext,
} from "@tanstack/react-router";
import { CheckIcon } from "lucide-react";
import { useEffect } from "react";
import { z } from "zod";

import { RouteErrorFallback } from "@/components/layout";
import { FrequentlyAskedQuestions, PriceCard } from "@/components/pricing";
import authClient from "@/lib/auth/authClient";
import { hasBilling } from "@/lib/config/env.config";
import pricing from "@/lib/config/pricing.config";
import { getTierFromEntitlements } from "@/lib/util";
import createMetaTags from "@/lib/util/createMetaTags";
import getPersonalWorkspaceId from "@/lib/util/personalWorkspace";
import { fetchSession } from "@/server/functions/auth";
import { getEntitlements } from "@/server/functions/entitlements";
import { getPrices } from "@/server/functions/prices";
import { getOrgSubscription } from "@/server/functions/subscriptions";

import type { Subscription } from "@omnidotdev/providers/billing";
import type { Price } from "@/components/pricing";
import type { Workspace } from "@/lib/context/workspace.context";

const searchSchema = z.object({
  tier: z
    .string()
    .pipe(z.enum(["free", "pro", "team"]))
    .optional(),
  signin: z.boolean().optional(),
});

// Free has no Stripe price, so its card is a copy of the catalog tier
// catalog-snapshot: synapse features (omni-api planConfigs.ts)
const FREE_PRICE: Price = {
  id: "free-price",
  active: true,
  currency: "usd",
  unit_amount: 0,
  recurring: null,
  product: {
    id: "free-product",
    name: "Free",
    description: "Start for free with managed credits or your own keys.",
    marketing_features: [
      { name: "10,000 requests per month" },
      { name: "3 API keys" },
      { name: "All models supported" },
      { name: "Usage analytics" },
      { name: "Bring your own provider keys" },
    ],
  },
  metadata: {},
};

// Fallback for the Team card while billing has no Team price; a synced price
// carries the catalog's own feature lines
// catalog-snapshot: synapse features overageRates.requests (omni-api planConfigs.ts)
const TEAM_FEATURES = [
  { name: "1M requests/mo, then $0.10 per 1K" },
  { name: "Spending cap and usage alerts" },
  { name: "Pay-as-you-go managed credits (15% margin)" },
  { name: "Unlimited API keys" },
  { name: "Smart routing (cost, quality, latency)" },
  { name: "All modalities (STT, TTS, images, embeddings)" },
  { name: "1-year analytics retention" },
  { name: "Unlimited workspaces" },
];

/**
 * Free tier card with auth-aware CTA.
 */
const FreeTierCard = ({ tier }: { tier: string | null }) => {
  const { auth } = useRouteContext({ strict: false });
  const price = FREE_PRICE;
  const isCurrentPlan = !!auth && (!tier || tier === "Free");
  const { redirect: returnTo } = Route.useSearch();

  const { mutateAsync: signIn, isPending: isSignInPending } = useMutation({
    mutationFn: async () =>
      await authClient.signIn.social({
        provider: "omni",
        callbackURL: returnTo ?? "/dashboard",
        disableRedirect: false,
      }),
  });

  return (
    <CardRoot className="flex w-full max-w-lg flex-col overflow-hidden transition-all duration-300 lg:min-w-80">
      <CardHeader className="bg-muted pb-3 lg:min-h-50.5 dark:bg-surface-elevated">
        <div className="flex flex-1 flex-col">
          <CardTitle className="text-lg">Free</CardTitle>

          <CardDescription className="mt-2 mb-4 flex-1">
            {price.product.description}
          </CardDescription>

          <p className="font-semibold text-lg">
            <span className="text-gradient">$0</span>
            <span className="pl-1 font-normal text-muted-foreground text-sm">
              /forever
            </span>
          </p>
        </div>

        {isCurrentPlan ? (
          <Button variant="solid" disabled>
            Current plan
          </Button>
        ) : auth ? (
          <Button variant="solid" disabled>
            Free
          </Button>
        ) : (
          <Button
            variant="solid"
            disabled={isSignInPending}
            onClick={() => signIn()}
          >
            Get Started
          </Button>
        )}
      </CardHeader>

      <CardContent className="flex-1 p-4">
        {price.product.marketing_features.map((feature) => (
          <div key={feature.name} className="flex items-start gap-2 text-left">
            <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" />
            <p>{feature.name}</p>
          </div>
        ))}
      </CardContent>
    </CardRoot>
  );
};

/**
 * Team tier card with Stripe-backed subscribe CTA.
 */
const TeamTierCard = ({
  tier,
  teamPrice,
  interval,
  orgSubscriptions,
  organizations,
}: {
  tier: string | null;
  teamPrice: Price | null;
  interval: "month" | "year";
  orgSubscriptions: Record<string, Subscription | null>;
  organizations: Workspace[];
}) => {
  const isCurrentPlan = tier === "Team";

  // When a Stripe price exists for Team, render via PriceCard, which buys it
  // on the account hub
  if (teamPrice) {
    return (
      <PriceCard
        price={{
          ...teamPrice,
          product: {
            ...teamPrice.product,
            marketing_features: teamPrice.product.marketing_features.length
              ? teamPrice.product.marketing_features
              : TEAM_FEATURES,
          },
        }}
        orgSubscriptions={orgSubscriptions}
        organizations={organizations}
      />
    );
  }

  // Static fallback when Team price isn't in Stripe yet
  return (
    <CardRoot className="flex w-full max-w-lg flex-col overflow-hidden transition-all duration-300 lg:min-w-80">
      <CardHeader className="bg-muted pb-3 lg:min-h-50.5 dark:bg-surface-elevated">
        <div className="flex flex-1 flex-col">
          <CardTitle className="text-lg">Team</CardTitle>

          <CardDescription className="mt-2 mb-4 flex-1">
            Collaborate with managed keys and RBAC
          </CardDescription>

          <p className="font-semibold text-lg">
            <span className="text-gradient">
              $
              {interval === "year"
                ? pricing.team.yearlyPrice / 100
                : pricing.team.monthlyPrice / 100}
            </span>
            <span className="pl-1 font-normal text-muted-foreground text-sm">
              /{interval === "year" ? "year" : "month"}
            </span>
          </p>
        </div>

        {isCurrentPlan ? (
          <Button variant="solid" disabled>
            Current plan
          </Button>
        ) : (
          <Button variant="solid" asChild>
            <a href="mailto:sales@omni.dev">Contact Sales</a>
          </Button>
        )}
      </CardHeader>

      <CardContent className="flex-1 p-4">
        {TEAM_FEATURES.map((feature) => (
          <div key={feature.name} className="flex items-start gap-2 text-left">
            <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" />
            <p>{feature.name}</p>
          </div>
        ))}
      </CardContent>
    </CardRoot>
  );
};

/**
 * Pricing page.
 */
const PricingPage = () => {
  const {
    prices = [],
    tier = null,
    orgSubscriptions = {},
    organizations = [],
  } = Route.useLoaderData();
  const { signin, redirect: returnTo } = Route.useSearch();

  const tabs = useTabs({ defaultValue: "month" });

  // Auto-trigger OAuth sign-in when redirected from a protected route, and
  // return to the page asked for afterwards. Only one tab signs in at a time:
  // tabs starting together would overwrite each other's sign-in state, so the
  // others reload once it completes
  useEffect(() => {
    if (!signin) return;

    startSignInOnce(() =>
      authClient.signIn.social({
        provider: "omni",
        callbackURL: returnTo ?? "/dashboard",
        disableRedirect: false,
      }),
    ).catch(() => {
      // The sign-in button on the page covers a redirect that fails
    });
  }, [signin, returnTo]);

  // Filter by billing interval and deduplicate by product name (keep first match)
  const seen = new Set<string>();
  const filteredPrices = prices
    .filter((price: Price) => price.recurring?.interval === tabs.value)
    .filter((price: Price) => {
      const name = price.product.name.toLowerCase();
      if (seen.has(name)) return false;
      seen.add(name);
      return true;
    });

  // Synapse is sold monthly only, so the interval switch shows only while a
  // yearly price is on sale
  const hasYearly = prices.some(
    (price: Price) => price.recurring?.interval === "year",
  );

  // Extract Team price from Stripe (if it exists) so it renders via TeamTierCard
  const teamPrice =
    filteredPrices.find(
      (p: Price) =>
        p.metadata?.tier === "team" || p.product.name.toLowerCase() === "team",
    ) ?? null;

  // Remaining prices (exclude Team since it has its own card)
  const cardPrices = filteredPrices.filter((p: Price) => p !== teamPrice);

  return (
    <div className="relative flex h-full flex-col items-center px-4 py-8 text-center">
      {/* Background glow orb */}
      <div className="pointer-events-none absolute top-0 left-1/2 size-[500px] -translate-x-1/2 rounded-full bg-primary/5 blur-[120px]" />

      <h1 className="relative my-6 font-bold text-4xl text-gradient">
        Simple, transparent pricing
      </h1>

      <h2 className="font-medium text-muted-foreground text-xl">
        Start for free. As your business grows, upgrade to fit your needs.
      </h2>

      <TabsRootProvider
        value={tabs}
        className="mt-12 flex w-full flex-col lg:w-fit"
      >
        {hasYearly && (
          <TabsList className="place-self-center">
            <TabsTrigger value="month">Monthly</TabsTrigger>
            <TabsTrigger value="year">
              Yearly{" "}
              <span className="ml-1.5 rounded-full bg-primary/10 px-1.5 py-0.5 font-medium text-primary text-xs dark:text-primary-300">
                Save 20%
              </span>
            </TabsTrigger>
          </TabsList>
        )}

        {tabs.value != null && (
          <TabsContent
            value={tabs.value}
            className="mt-4 flex flex-col items-center gap-6 lg:flex-row lg:items-stretch"
          >
            <FreeTierCard tier={tier} />

            {cardPrices.map((price: Price) => (
              <PriceCard
                key={price.id}
                price={price}
                orgSubscriptions={orgSubscriptions}
                organizations={organizations}
              />
            ))}

            <TeamTierCard
              tier={tier}
              teamPrice={teamPrice}
              interval={tabs.value as "month" | "year"}
              orgSubscriptions={orgSubscriptions}
              organizations={organizations}
            />
          </TabsContent>
        )}
      </TabsRootProvider>

      <p className="mt-8 text-center text-muted-foreground text-sm">
        Need dedicated capacity?{" "}
        <a href="mailto:sales@omni.dev" className="text-primary underline">
          Contact Sales
        </a>
      </p>

      <FrequentlyAskedQuestions className="mt-12 w-full" />
    </div>
  );
};

export const Route = createFileRoute("/pricing")({
  errorComponent: RouteErrorFallback,
  head: () => ({ meta: createMetaTags({ title: "Pricing" }) }),
  // A signed-in page reached while signed out arrives with that page in
  // `redirect` (same-origin paths only), and sign-in returns to it
  validateSearch: (search: Record<string, unknown>) => ({
    ...searchSchema.parse(search),
    ...validateReturnSearch(search),
  }),
  beforeLoad: ({ context: { auth }, search }) => {
    if (auth?.user?.identityProviderId && search.redirect) {
      throw redirect({ href: search.redirect });
    }
  },
  loader: async () => {
    // Only fetch prices when billing is configured; otherwise checkout is
    // unavailable and paid tiers degrade to a Contact Sales CTA
    const [prices, sessionData] = await Promise.all([
      hasBilling ? getPrices() : Promise.resolve([] as Price[]),
      fetchSession(),
    ]);

    const { session, organizations } = sessionData;

    // The current plan is the personal workspace's, which a personal plan
    // purchase subscribes
    let tier: string | null = null;
    const personalWorkspaceId = getPersonalWorkspaceId(organizations);
    if (session?.user.identityProviderId && personalWorkspaceId) {
      const entitlements = await getEntitlements({
        data: { entityType: "organization", entityId: personalWorkspaceId },
      }).catch(() => null);

      tier = getTierFromEntitlements(entitlements);
    }

    // Fetch org subscriptions for all user organizations
    const orgSubscriptions: Record<string, Subscription | null> = {};

    if (organizations.length > 0) {
      const subscriptionPromises = organizations.map(
        async (org: { id: string }) => {
          try {
            const subscription = await getOrgSubscription({
              data: { organizationId: org.id },
            });
            return { orgId: org.id, subscription };
          } catch {
            return { orgId: org.id, subscription: null };
          }
        },
      );

      const results = await Promise.all(subscriptionPromises);
      for (const { orgId, subscription } of results) {
        orgSubscriptions[orgId] = subscription;
      }
    }

    return { prices, tier, orgSubscriptions, organizations };
  },
  component: PricingPage,
});
