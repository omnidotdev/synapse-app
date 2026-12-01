import { toWorkspaceOption } from "@omnidotdev/thornberry/workspace-switcher";

import type { WorkspaceOption } from "@omnidotdev/thornberry/workspace-switcher";
import type { Workspace } from "@/lib/context";

/**
 * Map a workspace from the session claims onto a picker entry the standard
 * way (logo, Personal badge, handle), falling back to its handle when it has
 * no name
 */
const workspaceOption = (
  workspace: Workspace,
  overrides: Partial<WorkspaceOption> = {},
): WorkspaceOption =>
  toWorkspaceOption(
    { ...workspace, name: workspace.name || `@${workspace.slug}` },
    overrides,
  );

export default workspaceOption;
