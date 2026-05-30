import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/prisma";

const PM_BRIDGE_URL = process.env.PM_BRIDGE_URL ?? "";
const PM_BRIDGE_SECRET = process.env.PM_BRIDGE_SECRET ?? "";

interface QueuedMessage {
  content: string;
  kind?: string;
  esc_id?: string;
  ts?: number;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  if (!PM_BRIDGE_URL || !PM_BRIDGE_SECRET) {
    return NextResponse.json({ messages: [], count: 0 });
  }

  const { token } = await params;
  try {
    const res = await fetch(`${PM_BRIDGE_URL}/poll/${encodeURIComponent(token)}`, {
      headers: { Authorization: `Bearer ${PM_BRIDGE_SECRET}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      return NextResponse.json({ messages: [], count: 0 });
    }
    const data = (await res.json()) as { messages?: QueuedMessage[]; count?: number };

    // Persist each queued message as an assistant DialogueMessage (fromArmand=true)
    const queued = Array.isArray(data?.messages) ? data.messages : [];
    if (queued.length > 0) {
      try {
        let dialogue = await db.dialogue.findUnique({ where: { token } });
        if (!dialogue) {
          dialogue = await db.dialogue.create({
            data: { token, channel: "web" },
          });
        }
        for (const m of queued) {
          if (!m?.content) continue;
          await db.dialogueMessage.create({
            data: {
              dialogueId: dialogue.id,
              role: "assistant",
              content: m.content,
              channel: "web",
              fromArmand: true,
            },
          });
        }
      } catch (err: any) {
        console.error("[poll] persist queued message error:", err?.message ?? err);
      }
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ messages: [], count: 0 });
  }
}
