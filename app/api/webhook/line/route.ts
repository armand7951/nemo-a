import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/prisma";
import {
  validateLineSignature,
  sendLineReply,
} from "@/lib/line";

interface LineMessageEvent {
  type: string;
  replyToken?: string;
  source?: { userId?: string };
  message?: { type: string; text?: string };
}

interface BridgeReply {
  reply: string;
  escalated?: boolean;
  rule_triggered?: number | null;
  rule_name?: string | null;
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-line-signature");

  if (!validateLineSignature(rawBody, signature, process.env.LINE_CHANNEL_SECRET)) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let parsed: { events?: LineMessageEvent[] };
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const events = parsed.events ?? [];
  const bridgeUrl = process.env.PM_BRIDGE_URL;
  const bridgeSecret = process.env.BRIDGE_SECRET;
  const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;

  for (const event of events) {
    if (event.type !== "message" || event.message?.type !== "text") continue;

    const userId = event.source?.userId;
    const replyToken = event.replyToken;
    const text = event.message.text;

    if (!userId || !replyToken || !text) continue;

    const dialogueToken = `line:${userId}`;

    try {
      // Upsert dialogue
      let dialogue = await db.dialogue.findUnique({
        where: { token: dialogueToken },
      });

      if (!dialogue) {
        dialogue = await db.dialogue.create({
          data: {
            token: dialogueToken,
            channel: "line",
            externalId: userId,
          },
        });
      } else {
        await db.dialogue.update({
          where: { id: dialogue.id },
          data: { lastActiveAt: new Date() },
        });
      }

      // Save inbound user message
      await db.dialogueMessage.create({
        data: {
          dialogueId: dialogue.id,
          role: "user",
          content: text,
          channel: "line",
        },
      });

      // Forward to bridge
      if (!bridgeUrl || !bridgeSecret) {
        console.error("[line/webhook] bridge env not configured");
        continue;
      }

      let bridgeReply: BridgeReply | null = null;
      try {
        const bridgeRes = await fetch(`${bridgeUrl}/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-bridge-secret": bridgeSecret,
          },
          body: JSON.stringify({
            token: dialogueToken,
            message: text,
            history: [],
          }),
        });

        if (!bridgeRes.ok) {
          const errText = await bridgeRes.text().catch(() => "");
          console.error("[line/webhook] bridge error:", bridgeRes.status, errText);
        } else {
          bridgeReply = (await bridgeRes.json()) as BridgeReply;
        }
      } catch (err: any) {
        console.error("[line/webhook] bridge fetch error:", err?.message ?? err);
      }

      if (!bridgeReply || !bridgeReply.reply) continue;

      const escalated = Boolean(bridgeReply.escalated);
      const ruleTriggered =
        typeof bridgeReply.rule_triggered === "number"
          ? bridgeReply.rule_triggered
          : null;
      const ruleName = bridgeReply.rule_name ?? null;

      // Save assistant message
      await db.dialogueMessage.create({
        data: {
          dialogueId: dialogue.id,
          role: "assistant",
          content: bridgeReply.reply,
          channel: "line",
          escalated,
          ruleTriggered,
          ruleName,
        },
      });

      // Only auto-reply when not escalated
      if (!escalated) {
        await sendLineReply(replyToken, bridgeReply.reply, accessToken);
      }
    } catch (err: any) {
      console.error("[line/webhook] event error:", err?.message ?? err);
    }
  }

  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.json({ ok: true, service: "NemoClaw LINE webhook" });
}
