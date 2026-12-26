import { Badge } from "@omnidotdev/thornberry/badge";

import type { KeyMode } from "@/lib/billing/keyMode";

/**
 * Small label for how a key pays for its requests
 */
const KeyModeBadge = ({ mode }: { mode: KeyMode }) => (
  <Badge variant="outline" className="font-normal">
    {mode === "managed" ? "Credits" : "Provider keys"}
  </Badge>
);

export default KeyModeBadge;
