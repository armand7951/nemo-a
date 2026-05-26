/**
 * Gmail API reader – fetches and parses emails.
 */

export interface GmailEmail {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  fromEmail: string;
  to: string;
  date: string;
  snippet: string;
  body: string;
  labelIds: string[];
}

type GmailHeader = { name: string; value: string };
type GmailPart = { mimeType: string; body?: { data?: string }; parts?: GmailPart[] };
type GmailMessageResource = {
  id: string;
  threadId: string;
  labelIds: string[];
  snippet: string;
  payload: {
    headers: GmailHeader[];
    body?: { data?: string };
    parts?: GmailPart[];
  };
};

function decodeBase64(data: string): string {
  try {
    return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf-8");
  } catch {
    return "";
  }
}

function extractBody(payload: GmailMessageResource["payload"]): string {
  // Try plain text body directly
  if (payload.body?.data) return decodeBase64(payload.body.data);

  // Walk parts for text/plain
  function walkParts(parts: GmailPart[]): string {
    for (const part of parts) {
      if (part.mimeType === "text/plain" && part.body?.data) {
        return decodeBase64(part.body.data);
      }
      if (part.parts) {
        const nested = walkParts(part.parts);
        if (nested) return nested;
      }
    }
    return "";
  }

  if (payload.parts) return walkParts(payload.parts);
  return "";
}

function getHeader(headers: GmailHeader[], name: string): string {
  return headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";
}

function extractEmail(raw: string): string {
  const match = raw.match(/<(.+?)>/);
  return match ? match[1] : raw.trim();
}

export async function listUnreadEmails(
  accessToken: string,
  maxResults = 8
): Promise<GmailEmail[]> {
  // Fetch list of unread message IDs
  const listResp = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=is:unread+in:inbox&maxResults=${maxResults}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!listResp.ok) {
    const err = await listResp.text();
    throw new Error(`Gmail list failed (${listResp.status}): ${err}`);
  }

  const listData = (await listResp.json()) as { messages?: { id: string; threadId: string }[] };
  const messageIds = listData.messages ?? [];

  if (messageIds.length === 0) return [];

  // Fetch full message details in parallel (max 5 concurrent)
  const emails: GmailEmail[] = [];
  const chunks = [];
  for (let i = 0; i < messageIds.length; i += 5) {
    chunks.push(messageIds.slice(i, i + 5));
  }

  for (const chunk of chunks) {
    const results = await Promise.all(
      chunk.map(async ({ id, threadId }) => {
        const msgResp = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=full`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (!msgResp.ok) return null;
        const msg = (await msgResp.json()) as GmailMessageResource;

        const headers = msg.payload.headers;
        const from = getHeader(headers, "From");
        return {
          id: msg.id,
          threadId: msg.threadId,
          subject: getHeader(headers, "Subject") || "(no subject)",
          from,
          fromEmail: extractEmail(from),
          to: getHeader(headers, "To"),
          date: getHeader(headers, "Date"),
          snippet: msg.snippet,
          body: extractBody(msg.payload).slice(0, 2000), // cap at 2k chars
          labelIds: msg.labelIds,
        } satisfies GmailEmail;
      })
    );
    emails.push(...results.filter(Boolean) as GmailEmail[]);
  }

  return emails;
}
