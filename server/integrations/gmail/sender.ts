import { getGmailAccessToken } from "./token";

export async function sendGmailReply(
  userId: string,
  opts: {
    to: string;
    subject: string;
    body: string;
    gmailMessageId?: string;  // original message ID for threading
  }
): Promise<{ messageId: string; threadId: string }> {
  const accessToken = await getGmailAccessToken(userId);

  // If we have the original message ID, fetch threadId for proper threading
  let threadId: string | undefined;
  if (opts.gmailMessageId) {
    const msgRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${opts.gmailMessageId}?fields=threadId`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (msgRes.ok) {
      const msg = await msgRes.json() as { threadId: string };
      threadId = msg.threadId;
    }
  }

  // Build RFC 2822 email
  const lines = [
    `To: ${opts.to}`,
    `Subject: ${opts.subject}`,
    `Content-Type: text/plain; charset=UTF-8`,
    `MIME-Version: 1.0`,
  ];
  if (opts.gmailMessageId) {
    lines.push(`In-Reply-To: <${opts.gmailMessageId}>`);
    lines.push(`References: <${opts.gmailMessageId}>`);
  }
  lines.push("", opts.body); // blank line separates headers from body

  const raw = lines.join("\r\n");
  const encoded = Buffer.from(raw)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");

  const sendRes = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        raw: encoded,
        ...(threadId ? { threadId } : {}),
      }),
    }
  );

  if (!sendRes.ok) {
    const err = await sendRes.text();
    throw new Error(`Gmail send failed ${sendRes.status}: ${err}`);
  }

  const result = await sendRes.json() as { id: string; threadId: string };
  return { messageId: result.id, threadId: result.threadId };
}
