import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";
import { db } from "@/lib/prisma";
import { processLineMessage } from "@/server/integrations/line/handler";

// Verify LINE signature
function verifySignature(body: string, signature: string): boolean {
  const secret = process.env.LINE_CHANNEL_SECRET ?? "";
  const hmac = createHmac("sha256", secret).update(body).digest("base64");
  return hmac === signature;
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-line-signature") ?? "";

  if (!verifySignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
  }

  const body = JSON.parse(rawBody) as { destination: string; events: any[] };

  // Find the NemoClaw user who owns this LINE OA by destination (LINE OA userId)
  // The destination is the LINE OA's userId. We match it against stored lineConfig.
  const users = await db.user.findMany({
    where: { lineConfig: { not: {} } },
    select: { id: true, lineConfig: true },
  });

  const ownerUser = users.find((u) => {
    const cfg = u.lineConfig as Record<string, string> | null;
    return cfg?.lineOAUserId === body.destination;
  });

  if (!ownerUser) {
    // If no user found, process for the first user (single-user mode)
    const firstUser = await db.user.findFirst({ select: { id: true } });
    if (!firstUser) return NextResponse.json({ ok: true });

    for (const event of body.events) {
      if (event.type === "message" && event.message?.type === "text") {
        await processLineMessage(firstUser.id, event).catch(console.error);
      }
    }
    return NextResponse.json({ ok: true });
  }

  for (const event of body.events) {
    if (event.type === "message" && event.message?.type === "text") {
      await processLineMessage(ownerUser.id, event).catch(console.error);
    }
  }

  return NextResponse.json({ ok: true });
}

// LINE requires a GET endpoint for webhook verification
export async function GET() {
  return NextResponse.json({ ok: true, service: "NemoClaw LINE Webhook" });
}
