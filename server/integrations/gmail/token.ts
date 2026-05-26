/**
 * Gmail OAuth token management.
 * Retrieves stored access_token from the Account table and refreshes if expired.
 */
import { db } from "@/lib/prisma";

export async function getGmailAccessToken(userId: string): Promise<string> {
  const account = await db.account.findFirst({
    where: { userId, provider: "google" },
    select: {
      access_token: true,
      refresh_token: true,
      expires_at: true,
    },
  });

  if (!account?.access_token) {
    throw new Error("No Google account linked. Please sign in again.");
  }

  // Check if expired (expires_at is Unix seconds)
  const nowSec = Math.floor(Date.now() / 1000);
  const isExpired = account.expires_at && account.expires_at < nowSec + 60;

  if (!isExpired) return account.access_token;

  // Refresh the token
  if (!account.refresh_token) {
    throw new Error("No refresh token. Please sign in again to grant offline access.");
  }

  const resp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      grant_type: "refresh_token",
      refresh_token: account.refresh_token,
    }),
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`Token refresh failed: ${err}`);
  }

  const data = (await resp.json()) as {
    access_token: string;
    expires_in: number;
    token_type: string;
  };

  // Update the Account table with new token
  await db.account.updateMany({
    where: { userId, provider: "google" },
    data: {
      access_token: data.access_token,
      expires_at: Math.floor(Date.now() / 1000) + data.expires_in,
    },
  });

  return data.access_token;
}
