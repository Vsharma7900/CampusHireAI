import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const GOOGLE_JWKS_ENDPOINT = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

let cachedJwks = {
  keys: [],
  expiresAt: 0,
};

/**
 * Read Google OAuth2 environment configuration.
 */
export function getGoogleOAuthConfig() {
  return {
    clientId: process.env.GOOGLE_CLIENT_ID?.trim() || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET?.trim() || '',
    callbackUrl:
      process.env.GOOGLE_CALLBACK_URL?.trim() ||
      'http://localhost:5000/api/auth/google/callback',
  };
}

/**
 * Return true when Google OAuth credentials are configured.
 */
export function isGoogleOAuthConfigured() {
  const { clientId, clientSecret } = getGoogleOAuthConfig();
  return Boolean(clientId && clientSecret);
}

/**
 * Build the Google OAuth2 consent screen URL with CSRF state.
 */
export function buildGoogleAuthUrl(state) {
  const { clientId, callbackUrl } = getGoogleOAuthConfig();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'select_account',
    state,
  });

  return `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`;
}

/**
 * Parse ADMIN_EMAILS env allowlist into a normalized Set.
 */
export function getAdminEmailAllowlist() {
  const raw = process.env.ADMIN_EMAILS || '';
  return new Set(
    raw
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean)
  );
}

/**
 * Determine a user's role based on the server-side ADMIN_EMAILS allowlist
 * while preserving any existing admin role granted in the database.
 */
export function resolveUserRoleFromEmail(email, existingRole = null) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const allowlist = getAdminEmailAllowlist();

  if (allowlist.has(normalizedEmail)) {
    return 'admin';
  }

  return existingRole === 'admin' ? 'admin' : 'student';
}

/**
 * Fetch and cache Google's public JWKS keys for verifying RS256 ID token signatures.
 */
async function getGoogleJwksKeys(fetchImpl = fetch) {
  if (cachedJwks.keys.length > 0 && Date.now() < cachedJwks.expiresAt) {
    return cachedJwks.keys;
  }

  const res = await fetchImpl(GOOGLE_JWKS_ENDPOINT);
  const data = await res.json();
  if (!res.ok || !Array.isArray(data?.keys)) {
    throw new Error('Failed to fetch Google JWKS public keys.');
  }

  cachedJwks = {
    keys: data.keys,
    expiresAt: Date.now() + 60 * 60 * 1000,
  };
  return cachedJwks.keys;
}

/**
 * Cryptographically verify a Google OIDC id_token JWT (Header + Payload + Signature).
 */
export async function verifyGoogleIdToken(
  idToken,
  { clientId, fetchImpl = fetch, jwksKeys = null } = {}
) {
  const decoded = jwt.decode(idToken, { complete: true });
  if (!decoded || !decoded.header || !decoded.payload || !decoded.signature) {
    throw new Error('Malformed Google ID token (missing header, payload, or signature).');
  }

  if (decoded.header.alg !== 'RS256' || !decoded.header.kid) {
    throw new Error('Unsupported Google ID token signing algorithm.');
  }

  const keys = jwksKeys || (await getGoogleJwksKeys(fetchImpl));
  const matchingJwk = keys.find((key) => key.kid === decoded.header.kid);
  if (!matchingJwk) {
    throw new Error('No matching Google signing key found for token kid.');
  }

  const publicKey = crypto.createPublicKey({ key: matchingJwk, format: 'jwk' });
  const verifiedPayload = jwt.verify(idToken, publicKey, {
    algorithms: ['RS256'],
    audience: clientId,
    issuer: GOOGLE_ISSUERS,
  });

  if (verifiedPayload.email_verified !== true || !verifiedPayload.email || !verifiedPayload.sub) {
    throw new Error('Google account email is missing or not verified.');
  }

  return {
    googleId: String(verifiedPayload.sub),
    email: String(verifiedPayload.email).trim().toLowerCase(),
    name: String(
      verifiedPayload.name || verifiedPayload.email.split('@')[0]
    ).trim(),
  };
}

/**
 * Exchange an authorization code with Google's token endpoint and verify
 * the returned OIDC id_token JWT (Header + Payload + Signature).
 */
export async function exchangeCodeForGoogleProfile(code, fetchImpl = fetch) {
  const { clientId, clientSecret, callbackUrl } = getGoogleOAuthConfig();
  if (!clientId || !clientSecret) {
    throw new Error('Google OAuth is not configured on the server.');
  }

  const tokenBody = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: callbackUrl,
    grant_type: 'authorization_code',
  });

  const tokenRes = await fetchImpl(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: tokenBody.toString(),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData?.id_token) {
    throw new Error(
      tokenData?.error_description || 'Failed to exchange Google OAuth code.'
    );
  }

  return verifyGoogleIdToken(tokenData.id_token, {
    clientId,
    fetchImpl,
  });
}

