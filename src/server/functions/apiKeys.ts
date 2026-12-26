import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { keyCreationErrorMessage, keyModeSchema } from "@/lib/billing/keyMode";
import { authMiddleware } from "@/server/middleware";
import { graphql } from "./graphql";

import type { KeyMode } from "@/lib/billing/keyMode";

/** How an API key pays for its requests */
type ApiKeyMode = KeyMode;

interface LinkedProvider {
  id: string;
  provider: string;
  keyHint: string;
}

interface ApiKey {
  id: string;
  name: string;
  keyHint: string;
  mode: ApiKeyMode;
  linkedProviders: LinkedProvider[];
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
}

interface CreateApiKeyResult {
  rawKey: string;
  apiKeyId: string;
  keyHint: string;
}

/**
 * The caller's personal workspace id: the default home (and billing entity)
 * for keys created outside a team workspace
 */
const personalWorkspaceId = (
  organizations: { id: string; type?: string }[],
): string | null =>
  organizations.find((org) => org.type === "personal")?.id ?? null;

/**
 * List the active API keys in the current user's personal workspace
 */
export const listApiKeys = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<ApiKey[]> => {
    const { accessToken } = context.session;
    const organizationId = personalWorkspaceId(context.organizations);

    if (!organizationId) {
      throw new Error("Sign in again to load your workspace");
    }

    const data = await graphql<{
      observer: { apiKeys: ApiKey[] };
    }>(
      accessToken,
      `query PersonalApiKeys($organizationId: UUID!) {
        observer {
          apiKeys(organizationId: $organizationId) {
            id
            name
            keyHint
            mode
            linkedProviders {
              id
              provider
              keyHint
            }
            createdAt
            lastUsedAt
            expiresAt
            revokedAt
          }
        }
      }`,
      { organizationId },
    );

    return data.observer?.apiKeys ?? [];
  });

const createKeySchema = z.object({
  name: z.string().min(1).max(100),
  mode: keyModeSchema,
});

/**
 * Create a new API key in the current user's personal workspace, which it
 * then bills. The API decides whether the workspace's plan allows the mode
 */
export const createApiKey = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .inputValidator((data) => createKeySchema.parse(data))
  .handler(async ({ data, context }): Promise<CreateApiKeyResult> => {
    const { accessToken } = context.session;
    const organizationId = personalWorkspaceId(context.organizations);

    if (!organizationId) {
      throw new Error("Sign in again to load your workspace");
    }

    const result = await graphql<{ generateApiKey: CreateApiKeyResult }>(
      accessToken,
      `mutation GenerateApiKey($input: GenerateApiKeyInput!) {
        generateApiKey(input: $input) {
          rawKey
          apiKeyId
          keyHint
        }
      }`,
      { input: { name: data.name, mode: data.mode, organizationId } },
    ).catch((error) => {
      throw new Error(keyCreationErrorMessage(error, data.mode));
    });

    return result.generateApiKey;
  });

const linkProviderSchema = z.object({
  apiKeyId: z.string().uuid(),
  providerKeyId: z.string().uuid(),
});

/**
 * Link a provider key to a Synapse API key
 */
export const linkProviderKey = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .inputValidator((data) => linkProviderSchema.parse(data))
  .handler(async ({ data, context }): Promise<boolean> => {
    const { accessToken } = context.session;

    const result = await graphql<{ linkProviderKey: boolean }>(
      accessToken,
      `mutation LinkProviderKey($apiKeyId: UUID!, $providerKeyId: UUID!) {
        linkProviderKey(apiKeyId: $apiKeyId, providerKeyId: $providerKeyId)
      }`,
      data,
    );

    return result.linkProviderKey;
  });

/**
 * Unlink a provider key from a Synapse API key
 */
export const unlinkProviderKey = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .inputValidator((data) => linkProviderSchema.parse(data))
  .handler(async ({ data, context }): Promise<boolean> => {
    const { accessToken } = context.session;

    const result = await graphql<{ unlinkProviderKey: boolean }>(
      accessToken,
      `mutation UnlinkProviderKey($apiKeyId: UUID!, $providerKeyId: UUID!) {
        unlinkProviderKey(apiKeyId: $apiKeyId, providerKeyId: $providerKeyId)
      }`,
      data,
    );

    return result.unlinkProviderKey;
  });

const revokeKeySchema = z.object({
  id: z.string().uuid(),
});

/**
 * Revoke an API key
 */
export const revokeApiKey = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .inputValidator((data) => revokeKeySchema.parse(data))
  .handler(async ({ data, context }): Promise<boolean> => {
    const { accessToken } = context.session;

    const result = await graphql<{ revokeApiKey: boolean }>(
      accessToken,
      `mutation RevokeApiKey($id: UUID!) {
        revokeApiKey(id: $id)
      }`,
      { id: data.id },
    );

    return result.revokeApiKey;
  });

export type { ApiKey, ApiKeyMode, CreateApiKeyResult, LinkedProvider };
export { createKeySchema };
