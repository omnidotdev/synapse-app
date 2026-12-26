import { z } from "zod";

/**
 * How a key pays for its requests.
 *
 * - `byok`: requests use the provider keys saved in Synapse, billed by each
 *   provider. Every plan
 * - `managed`: requests use Omni's provider accounts and draw from the
 *   workspace's prepaid credits, stopping when they run out. Pro and Team
 */
export const KEY_MODES = ["byok", "managed"] as const;

export type KeyMode = (typeof KEY_MODES)[number];

/**
 * A key mode chosen on the create form, exactly one of {@link KEY_MODES}.
 * Omitted means `byok`, the mode every plan has
 */
export const keyModeSchema = z.enum(KEY_MODES).default("byok");

/** Plans whose keys may draw from Synapse credits (case-insensitive) */
const CREDIT_TIERS = new Set(["pro", "team"]);

/**
 * Whether a workspace's plan includes credit-billed keys. UX only: the API
 * decides, so an unknown tier reads as not included
 * @param tier - Tier name from `getTierFromEntitlements` (e.g. "Pro")
 */
export const tierIncludesCredits = (tier: string | null | undefined): boolean =>
  !!tier && CREDIT_TIERS.has(tier.toLowerCase());

/** A failed key request, with the API's `extensions.code` when it sent one */
interface KeyRequestError {
  message?: string;
  code?: string;
}

/**
 * The message to show when creating a key fails. The API's refusals become
 * plain, actionable text; anything that is not an API refusal (a network or
 * HTTP failure) becomes a generic retry message so no internals reach the user
 * @param error - Error thrown by the GraphQL request
 * @param mode - Mode the key was requested in
 */
export const keyCreationErrorMessage = (
  error: unknown,
  mode: KeyMode,
): string => {
  const { message = "", code } = (error ?? {}) as KeyRequestError;

  if (code === "SERVICE_UNAVAILABLE") {
    return mode === "managed"
      ? "Synapse credits can't be checked right now. Try again in a minute, or create a key that uses your provider keys"
      : "Keys can't be created right now. Try again in a minute";
  }

  if (code === "FORBIDDEN") {
    if (/permission/i.test(message)) {
      return "Only workspace owners and admins can create keys";
    }

    return mode === "managed"
      ? "Keys that use Synapse credits come with Synapse Pro and Team. Upgrade, or create a key that uses your provider keys"
      : "This key can't be created on your plan";
  }

  // Any other API refusal (e.g. the key limit) is already written for users
  if (code && message) return message;

  return "The key could not be created. Try again in a minute";
};
