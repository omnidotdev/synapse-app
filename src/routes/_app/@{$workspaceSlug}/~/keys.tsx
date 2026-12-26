import { Button } from "@omnidotdev/thornberry/button";
import {
  CardContent,
  CardHeader,
  CardRoot,
  CardTitle,
} from "@omnidotdev/thornberry/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@omnidotdev/thornberry/table";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ClipboardCopyIcon,
  KeyIcon,
  Loader2Icon,
  PlusIcon,
  ShieldAlertIcon,
  TrashIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import KeyModeBadge from "@/components/dashboard/KeyModeBadge";
import KeyModeField from "@/components/dashboard/KeyModeField";
import { tierIncludesCredits } from "@/lib/billing/keyMode";
import { useWorkspace } from "@/lib/context";
import { getTierFromEntitlements } from "@/lib/util";
import getMaxApiKeys from "@/lib/util/getMaxApiKeys";
import { isWorkspaceHandle } from "@/lib/workspace/handle";
import { fetchSession } from "@/server/functions/auth";
import { getEntitlements } from "@/server/functions/entitlements";
import {
  createWorkspaceApiKey,
  listWorkspaceApiKeys,
  revokeWorkspaceApiKey,
} from "@/server/functions/workspaceApiKeys";

import type { KeyMode } from "@/lib/billing/keyMode";
import type { ApiKey } from "@/server/functions/apiKeys";

export const Route = createFileRoute("/_app/@{$workspaceSlug}/~/keys")({
  loader: async ({ params }) => {
    const { session, organizations } = await fetchSession();
    const workspace = organizations.find((org) =>
      isWorkspaceHandle(org.slug, params.workspaceSlug),
    );
    if (!session?.user.identityProviderId || !workspace) {
      return { entitlements: null };
    }
    // The key limit and plan are the workspace's, which these keys belong to
    // and whose credits a credit-billed key draws from
    const entitlements = await getEntitlements({
      data: { entityType: "organization", entityId: workspace.id },
    }).catch(() => null);
    return { entitlements };
  },
  component: WorkspaceKeysPage,
});

/**
 * Format a date string for display.
 */
const formatDate = (date: string | null) => {
  if (!date) return "Never";
  return new Date(date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

/**
 * Create workspace API key form.
 */
function CreateKeyForm({
  workspaceId,
  workspaceSlug,
  creditsIncluded,
  onClose,
}: {
  workspaceId: string;
  workspaceSlug: string;
  creditsIncluded: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [mode, setMode] = useState<KeyMode>("byok");
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const { mutate: create, isPending } = useMutation({
    mutationFn: async () =>
      await createWorkspaceApiKey({ data: { name, workspaceId, mode } }),
    onSuccess: (result) => {
      setCreatedKey(result.rawKey);
      queryClient.invalidateQueries({
        queryKey: ["workspaceApiKeys", workspaceId],
      });
    },
    onError: (error) => {
      if (error.message.includes("limit reached")) {
        toast.error("API key limit reached. Upgrade your plan for more keys");
        onClose();
        return;
      }
      toast.error(error.message);
    },
  });

  const copyKey = async () => {
    if (!createdKey) return;
    await navigator.clipboard.writeText(createdKey);
    setCopied(true);
    toast("Copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  if (createdKey) {
    return (
      <CardRoot className="border-primary/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlertIcon className="h-5 w-5 text-amber-500" />
            Save your API key
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-muted-foreground text-sm">
            Copy this key now. You will not be able to see it again.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded-md bg-muted px-3 py-2 font-mono text-sm">
              {createdKey}
            </code>
            <Button variant="outline" size="sm" onClick={copyKey}>
              <ClipboardCopyIcon className="h-4 w-4" />
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
          <Button variant="solid" onClick={onClose}>
            Done
          </Button>
        </CardContent>
      </CardRoot>
    );
  }

  return (
    <CardRoot>
      <CardHeader>
        <CardTitle className="text-base">Create API key</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="key-name" className="font-medium text-sm">
            Name
          </label>
          <input
            id="key-name"
            type="text"
            placeholder="e.g. Production, Development"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-md border bg-transparent px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </div>
        <KeyModeField
          value={mode}
          onChange={setMode}
          creditsIncluded={creditsIncluded}
          workspaceSlug={workspaceSlug}
          returnPath={`/@${workspaceSlug}/~/keys`}
        />
        <div className="flex gap-2">
          <Button
            variant="solid"
            disabled={!name.trim() || isPending}
            onClick={() => create()}
          >
            {isPending && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
            Create key
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </CardContent>
    </CardRoot>
  );
}

/**
 * Revoke confirmation dialog.
 */
function RevokeConfirm({
  apiKey,
  workspaceId,
  onClose,
}: {
  apiKey: ApiKey;
  workspaceId: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();

  const { mutateAsync: revoke, isPending } = useMutation({
    mutationFn: async () =>
      await revokeWorkspaceApiKey({ data: { id: apiKey.id } }),
    onSuccess: () => {
      toast("API key revoked");
      queryClient.invalidateQueries({
        queryKey: ["workspaceApiKeys", workspaceId],
      });
      onClose();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <CardRoot className="border-destructive/30">
      <CardContent className="flex flex-col gap-4 pt-6">
        <p className="font-medium">Revoke &ldquo;{apiKey.name}&rdquo;?</p>
        <p className="text-muted-foreground text-sm">
          Any applications using this key will lose access immediately. This
          action cannot be undone.
        </p>
        <div className="flex gap-2">
          <Button
            variant="destructive"
            disabled={isPending}
            onClick={() => revoke()}
          >
            {isPending && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
            Revoke key
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </CardContent>
    </CardRoot>
  );
}

/**
 * Workspace API keys management page.
 */
function WorkspaceKeysPage() {
  const { entitlements } = Route.useLoaderData();
  const { workspaceSlug } = Route.useParams();
  const { workspaces } = useWorkspace();
  const workspace = workspaces.find((w) =>
    isWorkspaceHandle(w.slug, workspaceSlug),
  );

  const [showCreate, setShowCreate] = useState(false);
  const [revoking, setRevoking] = useState<ApiKey | null>(null);

  const { data: keys = [], isLoading } = useQuery({
    queryKey: ["workspaceApiKeys", workspace?.id],
    queryFn: () =>
      listWorkspaceApiKeys({ data: { workspaceId: workspace?.id as string } }),
    enabled: !!workspace,
    staleTime: 0,
  });

  const maxKeys = getMaxApiKeys(entitlements);
  // Every key in the workspace counts toward its limit, whatever its mode
  const keyCount = keys.length;
  const atLimit = maxKeys !== null && keyCount >= maxKeys;
  const creditsIncluded = tierIncludesCredits(
    getTierFromEntitlements(entitlements),
  );

  if (!workspace) return null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">API Keys</h1>
          <p className="text-muted-foreground text-sm">
            Manage keys scoped to {workspace.name}
          </p>
        </div>
        {/* The key count and the create or upgrade action both depend on the
            keys, so they wait for the list to load */}
        {!showCreate && !isLoading && (
          <div className="flex items-center gap-3">
            {maxKeys !== null && (
              <span className="text-muted-foreground text-sm">
                {keyCount}/{maxKeys} keys
              </span>
            )}
            {atLimit ? (
              <Button variant="outline" asChild>
                <Link to="/pricing">Upgrade for more keys</Link>
              </Button>
            ) : (
              <Button variant="solid" onClick={() => setShowCreate(true)}>
                <PlusIcon className="mr-2 h-4 w-4" />
                Create key
              </Button>
            )}
          </div>
        )}
      </div>

      {showCreate && (
        <CreateKeyForm
          workspaceId={workspace.id}
          workspaceSlug={workspace.slug}
          creditsIncluded={creditsIncluded}
          onClose={() => setShowCreate(false)}
        />
      )}

      {revoking && (
        <RevokeConfirm
          apiKey={revoking}
          workspaceId={workspace.id}
          onClose={() => setRevoking(null)}
        />
      )}

      {isLoading ? (
        <CardRoot>
          <CardContent className="flex items-center justify-center py-12">
            <Loader2Icon className="h-6 w-6 animate-spin text-muted-foreground" />
          </CardContent>
        </CardRoot>
      ) : keys.length === 0 ? (
        <CardRoot>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <KeyIcon className="h-12 w-12 text-muted-foreground" />
            <div className="text-center">
              <p className="font-medium">No API keys</p>
              <p className="text-muted-foreground text-sm">
                Create a key to start using the Synapse API in this workspace
              </p>
            </div>
          </CardContent>
        </CardRoot>
      ) : (
        <CardRoot className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-primary/10">
                <TableHead className="px-4 py-3">Name</TableHead>
                <TableHead className="px-4 py-3">Key</TableHead>
                <TableHead className="hidden px-4 py-3 md:table-cell">
                  Created
                </TableHead>
                <TableHead className="hidden px-4 py-3 md:table-cell">
                  Last used
                </TableHead>
                <TableHead className="px-4 py-3" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {keys.map((key) => (
                <TableRow key={key.id}>
                  <TableCell className="px-4 py-3 font-medium">
                    <span className="flex items-center gap-2">
                      {key.name}
                      <KeyModeBadge mode={key.mode} />
                    </span>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                      synapse_****{key.keyHint}
                    </code>
                  </TableCell>
                  <TableCell className="hidden px-4 py-3 text-muted-foreground text-sm md:table-cell">
                    {formatDate(key.createdAt)}
                  </TableCell>
                  <TableCell className="hidden px-4 py-3 text-muted-foreground text-sm md:table-cell">
                    {formatDate(key.lastUsedAt)}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setRevoking(key)}
                      className="text-destructive hover:text-destructive"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardRoot>
      )}
    </div>
  );
}
