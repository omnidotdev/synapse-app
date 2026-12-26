import { Badge } from "@omnidotdev/thornberry/badge";
import {
  RadioGroupItem,
  RadioGroupItemControl,
  RadioGroupItemHiddenInput,
  RadioGroupItemText,
  RadioGroupLabel,
  RadioGroupRoot,
} from "@omnidotdev/thornberry/radio-group";
import { Link } from "@tanstack/react-router";

import useHubLoginHint from "@/lib/auth/useHubLoginHint";
import { buyCreditsUrl, upgradePlanUrl } from "@/lib/billing/hubLinks";
import { ACCOUNT_URL, BASE_URL } from "@/lib/config/env.config";

import type { KeyMode } from "@/lib/billing/keyMode";

interface Props {
  value: KeyMode;
  onChange: (mode: KeyMode) => void;
  /** Whether the workspace's plan includes keys that use Synapse credits */
  creditsIncluded: boolean;
  /** Workspace the key belongs to, whose plan and credits the links open */
  workspaceSlug?: string;
  /** Page the account hub returns to after an upgrade */
  returnPath: string;
  /** Account hub base URL, the configured one by default */
  accountUrl?: string;
}

const itemClassName =
  "items-start gap-3 space-x-0 rounded-md border p-3 data-[state=checked]:border-primary data-[disabled]:cursor-not-allowed";

/**
 * Choice of how a new key pays for its requests: the provider keys saved in
 * Synapse (every plan) or the workspace's Synapse credits (Pro and Team). The
 * plan check here is UX only; the API refuses a mode the plan lacks
 */
const KeyModeField = ({
  value,
  onChange,
  creditsIncluded,
  workspaceSlug,
  returnPath,
  accountUrl = ACCOUNT_URL,
}: Props) => {
  // Hub links open the hub as the account Synapse is signed in as
  const loginHint = useHubLoginHint();

  const upgradeHref = upgradePlanUrl(accountUrl, BASE_URL, {
    plan: "pro",
    interval: "month",
    workspaceSlug,
    returnPath,
    loginHint,
  });
  const creditsHref = buyCreditsUrl(accountUrl, { workspaceSlug, loginHint });

  return (
    <RadioGroupRoot
      value={value}
      onValueChange={({ value: next }) => {
        if (next === "byok" || next === "managed") onChange(next);
      }}
      className="w-full gap-2"
    >
      <RadioGroupLabel className="font-medium text-sm">
        Requests use
      </RadioGroupLabel>

      <RadioGroupItem value="byok" className={itemClassName}>
        <RadioGroupItemHiddenInput />
        <RadioGroupItemControl className="mt-1 shrink-0" />
        <span className="flex flex-col gap-1">
          <RadioGroupItemText>Your provider keys</RadioGroupItemText>
          <span className="text-muted-foreground text-xs">
            Requests use the provider keys saved in Synapse, billed by each
            provider. On every plan.
          </span>
        </span>
      </RadioGroupItem>

      <div className="flex flex-col gap-1.5">
        <RadioGroupItem
          value="managed"
          disabled={!creditsIncluded}
          className={itemClassName}
        >
          <RadioGroupItemHiddenInput />
          <RadioGroupItemControl className="mt-1 shrink-0" />
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2">
              <RadioGroupItemText>Synapse credits</RadioGroupItemText>
              {!creditsIncluded && <Badge variant="soft">Pro</Badge>}
            </span>
            <span className="text-muted-foreground text-xs">
              Requests use Omni&apos;s provider accounts and draw from this
              workspace&apos;s prepaid credits. They stop when the credits run
              out. With Pro or Team.
            </span>
          </span>
        </RadioGroupItem>

        {/* Links sit outside the option so following one never picks it */}
        {creditsIncluded ? (
          creditsHref && (
            <a
              href={creditsHref}
              className="self-start px-3 text-primary text-xs underline"
            >
              Buy credits
            </a>
          )
        ) : upgradeHref ? (
          <a
            href={upgradeHref}
            className="self-start px-3 text-primary text-xs underline"
          >
            Upgrade to Pro
          </a>
        ) : (
          <Link
            to="/pricing"
            className="self-start px-3 text-primary text-xs underline"
          >
            Upgrade to Pro
          </Link>
        )}
      </div>
    </RadioGroupRoot>
  );
};

export default KeyModeField;
