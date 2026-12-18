import { Button } from "@omnidotdev/thornberry/button";
import {
  CardContent,
  CardHeader,
  CardRoot,
  CardTitle,
} from "@omnidotdev/thornberry/card";
import { Link, createFileRoute } from "@tanstack/react-router";

import SpendingLimitCard from "@/components/dashboard/SpendingLimitCard";
import SubscriptionCard from "@/components/dashboard/SubscriptionCard";
import { useWorkspace } from "@/lib/context";
import {
  formatFeatureKey,
  formatFeatureValue,
  getTierFromEntitlements,
  isDisplayedEntitlement,
} from "@/lib/util";
import { isWorkspaceHandle } from "@/lib/workspace/handle";
import { fetchSession } from "@/server/functions/auth";
import { getEntitlements } from "@/server/functions/entitlements";
import { getSubscription } from "@/server/functions/subscriptions";

import type { Entitlement } from "@omnidotdev/providers/billing";

export const Route = createFileRoute("/_app/@{$workspaceSlug}/~/billing")({
  loader: async ({ params }) => {
    const { session, organizations } = await fetchSession();
    if (!session?.user.identityProviderId) {
      return {
        subscription: null,
        entitlements: null,
        entityType: "organization",
        entityId: "",
      };
    }

    const org = organizations.find((o) =>
      isWorkspaceHandle(o.slug, params.workspaceSlug),
    );
    if (!org) {
      return {
        subscription: null,
        entitlements: null,
        entityType: "organization",
        entityId: "",
      };
    }

    const entityType = "organization";
    const entityId = org.id;

    const [subscription, entitlements] = await Promise.all([
      getSubscription({ data: { entityType, entityId } }).catch(() => null),
      getEntitlements({ data: { entityType, entityId } }).catch(() => null),
    ]);

    return { subscription, entitlements, entityType, entityId };
  },
  component: WorkspaceBillingPage,
});

/** Workspace roles that may change billing settings (UX only; enforced server-side) */
const ADMIN_ROLES = new Set(["owner", "admin"]);

/**
 * Workspace billing page.
 */
function WorkspaceBillingPage() {
  const { workspaceSlug } = Route.useParams();
  const { workspaces } = useWorkspace();
  const { subscription, entitlements, entityId } = Route.useLoaderData();

  const tier = getTierFromEntitlements(entitlements);
  const org = workspaces.find((o) => isWorkspaceHandle(o.slug, workspaceSlug));

  if (!org) return null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-bold text-2xl">Billing</h1>
        <p className="text-muted-foreground text-sm">
          Manage subscription, payments, and entitlements for {org.slug}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <h2 className="font-semibold text-lg">Subscription</h2>
        {subscription ? (
          <SubscriptionCard
            subscription={subscription}
            workspaceSlug={org.slug}
          />
        ) : (
          <CardRoot>
            <CardContent className="pt-6">
              <p className="text-muted-foreground">
                {tier ? `${tier} plan` : "No active subscription"}
              </p>
              <Link to="/pricing">
                <Button variant="outline" className="mt-4">
                  View Plans
                </Button>
              </Link>
            </CardContent>
          </CardRoot>
        )}
      </div>

      {tier && tier !== "Free" && (
        <div className="flex flex-col gap-4">
          <h2 className="font-semibold text-lg">Spending Limit</h2>
          <SpendingLimitCard
            organizationId={entityId}
            canEdit={org.roles.some((role) => ADMIN_ROLES.has(role))}
          />
        </div>
      )}

      {entitlements?.entitlements && entitlements.entitlements.length > 0 && (
        <div className="flex flex-col gap-4">
          <h2 className="font-semibold text-lg">Entitlements</h2>
          <CardRoot>
            <CardHeader>
              <CardTitle className="text-base">Active Features</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-2 text-sm">
                {entitlements.entitlements
                  .filter((entitlement: Entitlement) =>
                    isDisplayedEntitlement(entitlement.featureKey),
                  )
                  .map((entitlement: Entitlement) => (
                    <li
                      key={entitlement.featureKey}
                      className="flex items-center justify-between"
                    >
                      <span>{formatFeatureKey(entitlement.featureKey)}</span>
                      <span className="text-muted-foreground">
                        {formatFeatureValue(
                          entitlement.featureKey,
                          entitlement.value,
                        )}
                      </span>
                    </li>
                  ))}
              </ul>
            </CardContent>
          </CardRoot>
        </div>
      )}
    </div>
  );
}
