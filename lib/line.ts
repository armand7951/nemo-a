import { createHmac, timingSafeEqual } from "crypto";

const LINE_REPLY_URL = "https://api.line.me/v2/bot/message/reply";
const LINE_PUSH_URL = "https://api.line.me/v2/bot/message/push";

/**
 * Validate LINE webhook signature.
 * LINE signs the raw request body with HMAC-SHA256 using the channel secret,
 * then base64-encodes the digest. The result is in the x-line-signature header.
 */
export function validateLineSignature(
  body: string,
  signature: string | null | undefined,
  secret: string | undefined
): boolean {
  if (!signature || !secret) return false;

  const expected = createHmac("sha256", secret).update(body).digest("base64");

  try {
    const sigBuf = Buffer.from(signature, "base64");
    const expBuf = Buffer.from(expected, "base64");
    if (sigBuf.length !== expBuf.length) return false;
    return timingSafeEqual(sigBuf, expBuf);
  } catch {
    return false;
  }
}

/**
 * Send a reply message using a one-time replyToken (valid for ~30s).
 * Logs and swallows errors so the webhook handler can keep processing.
 */
export async function sendLineReply(
  replyToken: string,
  text: string,
  accessToken: string | undefined
): Promise<void> {
  if (!accessToken) {
    console.error("[line] sendLineReply: missing LINE_CHANNEL_ACCESS_TOKEN");
    return;
  }

  try {
    const res = await fetch(LINE_REPLY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        replyToken,
        messages: [{ type: "text", text }],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("[line] reply failed:", res.status, errText);
    }
  } catch (err: any) {
    console.error("[line] reply error:", err?.message ?? err);
  }
}

/**
 * Push a message to a specific user (no replyToken required).
 * Used for proactive notifications and out-of-band assistant messages.
 */
export async function sendLinePush(
  to: string,
  text: string,
  accessToken: string | undefined
): Promise<void> {
  if (!accessToken) {
    console.error("[line] sendLinePush: missing LINE_CHANNEL_ACCESS_TOKEN");
    return;
  }

  try {
    const res = await fetch(LINE_PUSH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        to,
        messages: [{ type: "text", text }],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("[line] push failed:", res.status, errText);
    }
  } catch (err: any) {
    console.error("[line] push error:", err?.message ?? err);
  }
}
