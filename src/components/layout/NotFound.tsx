import { NotFoundPage } from "@omnidotdev/thornberry/not-found";

import app from "@/lib/config/app.config";

/**
 * 404 not found. Renders the shared Omni `<NotFoundPage>` (in-shell,
 * theme-aware, prominent "404"), branded with Synapse's synced catalog logo
 * (`bun brand:sync`), the same mark the header's `LogoLockup` shows. Home
 * points at the app root.
 */
const NotFound = () => (
  <NotFoundPage
    appName={app.name}
    appLogo={
      <img src="/brand/mark.svg" alt="" aria-hidden className="size-7" />
    }
  />
);

export default NotFound;
