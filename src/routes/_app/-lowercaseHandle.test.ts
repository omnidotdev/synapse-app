import { describe, expect, test } from "bun:test";

import { isWorkspaceHandle } from "@/lib/workspace/handle";

const { Route } = await import("./@{$workspaceSlug}");

/** Where the workspace layout's `beforeLoad` sent `href`, or undefined */
const redirectFor = async (
  href: string,
): Promise<{ href?: string; statusCode?: number } | undefined> => {
  try {
    await (
      Route.options.beforeLoad as unknown as (ctx: {
        params: { workspaceSlug: string };
        location: { href: string };
      }) => Promise<unknown>
    )({ params: { workspaceSlug: "acme" }, location: { href } });
    return undefined;
  } catch (error) {
    return (error as { options: { href?: string; statusCode?: number } })
      .options;
  }
};

describe("workspace handle addresses", () => {
  test("move a handle with capitals to its lowercase form for good", async () => {
    expect(await redirectFor("/@Acme/~/keys?tab=Active#Top")).toEqual(
      expect.objectContaining({
        href: "/@acme/~/keys?tab=Active#Top",
        statusCode: 301,
      }),
    );
  });

  test("leave a lowercase handle alone", async () => {
    expect(await redirectFor("/@acme/~/keys?tab=Active")).toBeUndefined();
  });
});

describe("isWorkspaceHandle", () => {
  test("matches a stored slug whatever its case", () => {
    expect(isWorkspaceHandle("acme", "acme")).toBe(true);
    expect(isWorkspaceHandle("Old-Handle", "old-handle")).toBe(true);
    expect(isWorkspaceHandle("acme", "acme-2")).toBe(false);
  });
});
