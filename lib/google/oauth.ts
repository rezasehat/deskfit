import "server-only";

import { google } from "googleapis";
import { OAuth2Client } from "google-auth-library";
import { decryptSecret } from "@/lib/storage/crypto";
import { StorageConnectionError } from "@/lib/storage/errors";
import type { StorageConnectionWithSecrets } from "@/lib/storage/types";

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";

export function getDriveScopeString() {
  return DRIVE_SCOPE;
}

export function getGoogleOAuthClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    throw new StorageConnectionError("Google OAuth environment variables are incomplete.");
  }

  return new OAuth2Client(clientId, clientSecret, redirectUri);
}

export function getGoogleConnectUrl(input: {
  state: string;
  loginHint?: string | null;
}) {
  const client = getGoogleOAuthClient();

  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [getDriveScopeString(), "openid", "email"],
    include_granted_scopes: true,
    state: input.state,
    login_hint: input.loginHint ?? undefined,
  });
}

export async function exchangeCodeForTokens(code: string) {
  const client = getGoogleOAuthClient();
  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);

  const oauth2 = google.oauth2({
    auth: client,
    version: "v2",
  });
  const userInfo = await oauth2.userinfo.get();

  return {
    refreshToken: tokens.refresh_token ?? null,
    accessToken: tokens.access_token ?? null,
    expiryDate: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
    scope: tokens.scope ?? getDriveScopeString(),
    googleAccountEmail: userInfo.data.email ?? "",
  };
}

export function setOAuthCredentials(
  refreshToken: string,
  accessToken?: string | null,
  expiryDate?: Date | number | null,
) {
  const client = getGoogleOAuthClient();
  client.setCredentials({
    refresh_token: refreshToken,
    access_token: accessToken ?? undefined,
    expiry_date:
      expiryDate instanceof Date
        ? expiryDate.getTime()
        : typeof expiryDate === "number"
          ? expiryDate
          : undefined,
  });

  return client;
}

export async function refreshAccessTokenFromStoredConnection(
  connection: StorageConnectionWithSecrets,
) {
  const refreshToken = decryptSecret(connection.encryptedRefreshToken);
  const accessToken = connection.encryptedAccessToken
    ? decryptSecret(connection.encryptedAccessToken)
    : null;
  const client = setOAuthCredentials(
    refreshToken,
    accessToken,
    connection.accessTokenExpiresAt instanceof Date
      ? connection.accessTokenExpiresAt
      : connection.accessTokenExpiresAt
        ? new Date(connection.accessTokenExpiresAt)
        : null,
  );

  const response = await client.refreshAccessToken();
  return {
    client,
    refreshToken,
    accessToken: response.credentials.access_token ?? accessToken,
    expiryDate: response.credentials.expiry_date
      ? new Date(response.credentials.expiry_date)
      : null,
  };
}
