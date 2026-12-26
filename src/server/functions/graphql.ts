import { API_BASE_URL, SYNAPSE_API_URL } from "@/lib/config/env.config";

const INTERNAL_URL = SYNAPSE_API_URL ? `${SYNAPSE_API_URL}/graphql` : undefined;
const PUBLIC_URL = `${API_BASE_URL}/graphql`;

/**
 * A failed synapse-api request. `code` is the first GraphQL error's
 * `extensions.code` (e.g. "FORBIDDEN"), absent for an HTTP failure
 */
export class GraphqlRequestError extends Error {
  readonly code: string | undefined;

  constructor(message: string, code?: string) {
    super(message);
    this.name = "GraphqlRequestError";
    this.code = code;
  }
}

/**
 * Execute a GraphQL query against synapse-api.
 * Tries the internal service URL first for lower latency, falls back to the
 * public URL if the internal network is unreachable.
 */
export const graphql = async <T>(
  accessToken: string,
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> => {
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
  };
  const body = JSON.stringify({ query, variables });

  let res: Response;

  if (INTERNAL_URL) {
    try {
      res = await fetch(INTERNAL_URL, { method: "POST", headers, body });
    } catch {
      // Internal networking unavailable, fall back to public URL
      res = await fetch(PUBLIC_URL, { method: "POST", headers, body });
    }
  } else {
    res = await fetch(PUBLIC_URL, { method: "POST", headers, body });
  }

  if (!res.ok) {
    throw new GraphqlRequestError(`GraphQL request failed: ${res.status}`);
  }

  const json = await res.json();

  if (json.errors?.length) {
    const [error] = json.errors;

    throw new GraphqlRequestError(error.message, error.extensions?.code);
  }

  return json.data;
};
