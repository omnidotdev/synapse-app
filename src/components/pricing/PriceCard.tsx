import { Format } from "@ark-ui/react";
import { workspacesUrl } from "@omnidotdev/providers/react";
import { Button } from "@omnidotdev/thornberry/button";
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardRoot,
  CardTitle,
} from "@omnidotdev/thornberry/card";
import { WorkspaceMenu } from "@omnidotdev/thornberry/workspace-switcher";
import { useMutation } from "@tanstack/react-query";
import {
  useNavigate,
  useRouteContext,
  useSearch,
} from "@tanstack/react-router";
import { CheckIcon, PlusIcon } from "lucide-react";

import authClient from "@/lib/auth/authClient";
import useHubLoginHint from "@/lib/auth/useHubLoginHint";
import { upgradePlanUrl } from "@/lib/billing/hubLinks";
import { ACCOUNT_URL, BASE_URL } from "@/lib/config/env.config";
import { capitalizeFirstLetter } from "@/lib/util";
import cn from "@/lib/utils";
import workspaceOption from "@/lib/workspace/workspaceOption";

import type { Price, Subscription } from "@omnidotdev/providers/billing";
import type { Workspace } from "@/lib/context/workspace.context";

export type { Price };

type Props = {
  price: Price;
  orgSubscriptions?: Record<string, Subscription | null>;
  organizations?: Workspace[];
};

// Synapse tier hierarchy for upgrade logic
const TIER_ORDER = ["free", "pro", "team"] as const;
type Tier = (typeof TIER_ORDER)[number];

// Stripe metadata uses "basic" for the first paid tier; normalize to "pro"
const normalizeTier = (raw: string | undefined): Tier => {
  if (raw === "basic") return "pro";
  if (raw === "pro") return raw;
  if (raw === "team") return "team";
  return "free";
};

/**
 * Price card. A paid plan is bought on the Omni account hub, the one place
 * Omni plans are sold: picking a workspace opens the hub's confirm step for
 * that plan and workspace, which runs checkout and returns here
 */
const PriceCard = ({
  price,
  orgSubscriptions = {},
  organizations = [],
}: Props) => {
  const { auth } = useRouteContext({ strict: false });
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { tier?: string };

  const tier = normalizeTier(price.metadata?.tier);
  const isProTier = tier === "pro";
  const isFreeTier = tier === "free";

  const { mutateAsync: signIn, isPending: isSignInPending } = useMutation({
    mutationFn: async () =>
      await authClient.signIn.social({
        provider: "omni",
        callbackURL: `/pricing?tier=${tier}`,
        disableRedirect: false,
      }),
  });

  const getOrgTier = (orgId: string): Tier => {
    const subscription = orgSubscriptions[orgId];
    if (!subscription) return "free";
    const productName = subscription.product?.name?.toLowerCase() ?? "";
    if (productName.includes("team")) return "team";
    if (productName.includes("pro")) return "pro";
    return "free";
  };

  const getTierIndex = (t: Tier): number => TIER_ORDER.indexOf(t);

  // Offer every workspace, upgradeable ones first; one already on this tier or
  // higher shows its plan and cannot be picked
  const allOrgs = organizations;
  const canUpgrade = (org: Workspace) =>
    getTierIndex(getOrgTier(org.id)) < getTierIndex(tier);
  const workspaceOptions = [
    ...allOrgs.filter(canUpgrade).map((org) =>
      workspaceOption(org, {
        status: { label: "Upgrade", tone: "brand" },
      }),
    ),
    ...allOrgs
      .filter((org) => !canUpgrade(org))
      .map((org) => {
        const orgTier = getOrgTier(org.id);

        return workspaceOption(org, {
          status: {
            label:
              orgTier === tier
                ? "Current plan"
                : capitalizeFirstLetter(orgTier),
          },
          disabled: true,
        });
      }),
  ];

  // Auto-open dropdown when returning from sign-in with tier param
  const shouldAutoOpen = search.tier === tier && !!auth;

  const interval = price.recurring?.interval === "year" ? "year" : "month";

  // Hub links open the hub as the account Synapse is signed in as
  const loginHint = useHubLoginHint();

  // The account hub's confirm step for this plan, for a workspace or (none
  // given) letting the hub ask
  const planUrl = (workspaceSlug?: string) =>
    upgradePlanUrl(ACCOUNT_URL, BASE_URL, {
      plan: tier,
      interval,
      workspaceSlug,
      loginHint,
    });

  // Picking a workspace opens the hub's confirm step for it
  const handleWorkspaceSelect = (workspaceId: string) => {
    const href = planUrl(allOrgs.find((org) => org.id === workspaceId)?.slug);

    if (href) window.location.assign(href);
  };

  // A new workspace is created on the account hub's workspaces console, the
  // one place workspaces are made
  const newWorkspaceHref = workspacesUrl(ACCOUNT_URL, { loginHint });

  const handleClick = () => {
    if (!auth) {
      signIn();
      return;
    }

    if (isFreeTier) {
      navigate({ to: "/dashboard" });
      return;
    }

    // Paid tier without orgs: the hub explains a plan needs a workspace
    if (!allOrgs.length) {
      const href = planUrl();
      if (href) window.location.assign(href);
      return;
    }
  };

  const showDropdown = !!auth && !isFreeTier && !!allOrgs.length;

  const buttonVariant = isProTier ? "solid" : "solid";

  const getButtonContent = () => {
    if (isFreeTier) return "Get Started";
    return `Continue with ${capitalizeFirstLetter(tier)}`;
  };

  return (
    <CardRoot
      key={price.product.name}
      className={cn(
        "flex w-full max-w-lg flex-col overflow-hidden transition-all duration-300 lg:min-w-80",
        isProTier && "border-primary/30",
      )}
    >
      <CardHeader className="bg-muted pb-3 lg:min-h-50.5 dark:bg-surface-elevated">
        <div className="flex flex-1 flex-col">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg">
              {capitalizeFirstLetter(price.product.name)}
            </CardTitle>

            {isProTier && (
              <span className="rounded-full bg-primary px-2.5 py-0.5 font-medium text-white text-xs">
                Recommended
              </span>
            )}
          </div>

          <CardDescription className="mt-2 mb-4 flex-1">
            {price.product.description}
          </CardDescription>

          {price.unit_amount != null && (
            <p className="font-semibold text-lg">
              <span className="text-gradient">
                <Format.Number
                  value={price.unit_amount / 100}
                  style="currency"
                  currency="USD"
                  notation="compact"
                  compactDisplay="short"
                />
              </span>

              <span className="pl-1 font-normal text-muted-foreground text-sm">
                /{price.recurring ? price.recurring.interval : "forever"}
              </span>
            </p>
          )}
        </div>

        {showDropdown ? (
          <WorkspaceMenu
            workspaces={workspaceOptions}
            onSelect={handleWorkspaceSelect}
            groupLabel="Your workspaces"
            defaultOpen={shouldAutoOpen}
            actions={
              newWorkspaceHref
                ? [
                    {
                      id: "create-new",
                      label: "New workspace",
                      icon: <PlusIcon className="size-4" />,
                      href: newWorkspaceHref,
                    },
                  ]
                : []
            }
          >
            <Button variant={buttonVariant}>{getButtonContent()}</Button>
          </WorkspaceMenu>
        ) : auth ? (
          <Button variant={buttonVariant} onClick={handleClick}>
            {getButtonContent()}
          </Button>
        ) : (
          <Button
            variant={buttonVariant}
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

export default PriceCard;
