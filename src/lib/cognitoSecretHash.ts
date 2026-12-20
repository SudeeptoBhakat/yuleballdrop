/**
 * Cognito app clients created with a client secret require SECRET_HASH on
 * every user-pool call. Amplify does not send it. This adds the hash to
 * outgoing Cognito JSON bodies when VITE_COGNITO_CLIENT_SECRET is set.
 *
 * A browser app should prefer a public app client with no secret. The secret
 * in a Vite variable is visible in the built JavaScript.
 */

export async function computeCognitoSecretHash(
  username: string,
  clientId: string,
  clientSecret: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(clientSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${username}${clientId}`),
  );
  const bytes = new Uint8Array(signature);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export async function injectCognitoSecretHash(
  body: string,
  clientId: string,
  clientSecret: string,
): Promise<string> {
  let parsed: Record<string, unknown>;
  try {
    const value = JSON.parse(body) as unknown;
    const record = asRecord(value);
    if (!record) return body;
    parsed = record;
  } catch {
    return body;
  }

  if (typeof parsed.ClientId === 'string' && parsed.ClientId !== clientId) return body;

  if (typeof parsed.Username === 'string' && typeof parsed.SecretHash !== 'string') {
    parsed.SecretHash = await computeCognitoSecretHash(parsed.Username, clientId, clientSecret);
  }

  const authParameters = asRecord(parsed.AuthParameters);
  if (authParameters && typeof authParameters.USERNAME === 'string' && typeof authParameters.SECRET_HASH !== 'string') {
    authParameters.SECRET_HASH = await computeCognitoSecretHash(authParameters.USERNAME, clientId, clientSecret);
  }

  const challengeResponses = asRecord(parsed.ChallengeResponses);
  if (
    challengeResponses &&
    typeof challengeResponses.USERNAME === 'string' &&
    typeof challengeResponses.SECRET_HASH !== 'string'
  ) {
    challengeResponses.SECRET_HASH = await computeCognitoSecretHash(
      challengeResponses.USERNAME,
      clientId,
      clientSecret,
    );
  }

  // RevokeToken uses the raw client secret, not a hash.
  if (typeof parsed.Token === 'string' && typeof parsed.ClientId === 'string' && typeof parsed.ClientSecret !== 'string') {
    parsed.ClientSecret = clientSecret;
  }

  return JSON.stringify(parsed);
}

const INSTALL_FLAG = '__yuleCognitoSecretHashFetch';

export function installCognitoSecretHashFetch(clientId: string, clientSecret: string) {
  if (!clientId || !clientSecret || typeof globalThis.fetch !== 'function') return;
  const host = globalThis as typeof globalThis & { [INSTALL_FLAG]?: boolean };
  if (host[INSTALL_FLAG]) return;
  host[INSTALL_FLAG] = true;

  const original = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const body = init?.body;
    if (!url.includes('cognito-idp.') || typeof body !== 'string') {
      return original(input, init);
    }
    const nextBody = await injectCognitoSecretHash(body, clientId, clientSecret);
    return original(input, { ...init, body: nextBody });
  };
}
