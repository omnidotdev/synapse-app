/**
 * Whether a workspace's stored slug is the handle a URL names. URLs are always
 * lowercase, while an older workspace may still hold a slug with capitals, so
 * the comparison ignores case
 * @param slug - The workspace's stored slug
 * @param handle - The handle from the URL
 */
export const isWorkspaceHandle = (slug: string, handle: string): boolean =>
  slug.toLowerCase() === handle.toLowerCase();
