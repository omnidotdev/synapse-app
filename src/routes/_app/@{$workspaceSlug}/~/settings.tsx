import { gatekeeperOrgManageUrl } from "@omnidotdev/providers/react";
import { Button } from "@omnidotdev/thornberry/button";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLinkIcon } from "lucide-react";

import { ACCOUNT_URL } from "@/lib/config/env.config";

export const Route = createFileRoute("/_app/@{$workspaceSlug}/~/settings")({
  component: WorkspaceSettingsPage,
});

/**
 * Workspace settings.
 * A workspace's name, address, and deletion are owned by the Omni account hub
 * (backed by Gatekeeper), so they stay consistent across every Omni product;
 * this page links there instead of re-implementing them
 */
function WorkspaceSettingsPage() {
  const { workspaceSlug } = Route.useParams();

  const manageUrl = ACCOUNT_URL
    ? gatekeeperOrgManageUrl(ACCOUNT_URL, workspaceSlug)
    : undefined;

  return (
    <div className="container mx-auto flex flex-col items-start gap-6 py-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-bold text-2xl">Workspace settings</h1>

        <p className="max-w-2xl text-muted-foreground">
          Your workspace's name, address, and deletion are managed in your Omni
          account, so they stay consistent across every Omni product you use.
        </p>
      </div>

      {manageUrl && (
        <Button variant="solid" asChild>
          <a href={manageUrl} target="_blank" rel="noopener noreferrer">
            Manage workspace in Omni
            <ExternalLinkIcon className="ml-2 h-4 w-4" />
          </a>
        </Button>
      )}
    </div>
  );
}
