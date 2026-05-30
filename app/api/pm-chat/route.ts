import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/prisma";

const PM_BRIDGE_URL = process.env.PM_BRIDGE_URL ?? "";
const PM_BRIDGE_SECRET = process.env.PM_BRIDGE_SECRET ?? "";

interface ChatBody {
  token: string;
  message: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
}

interface BridgeReply {
  reply: string;
  escalated?: boolean;
  rule_triggered?: number;
  rule_name?: string;
  actions?: string[];
}

export async function POST(req: NextRequest) {
  if (!PM_BRIDGE_URL || !PM_BRIDGE_SECRET) {
    return NextResponse.json(
      { error: "Bridge not configured (PM_BRIDGE_URL / PM_BRIDGE_SECRET)" },
      { status: 503 }
    );
  }

  let body: ChatBody;
  try {
    body = (await req.json()) as ChatBody;
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  if (!body.token || !body.message?.trim()) {
    return NextResponse.json(
      { error: "token and message required" },
      { status: 400 }
    );
  }

  // Upsert dialogue + persist user message before forwarding to bridge
  let dialogueId: string | null = null;
  try {
    let dialogue = await db.dialogue.findUnique({
      where: { token: body.token },
    });
    if (!dialogue) {
      dialogue = await db.dialogue.create({
        data: {
          token: body.token,
          channel: "web",
        },
      });
    } else {
      await db.dialogue.update({
        where: { id: dialogue.id },
        data: { lastActiveAt: new Date() },
      });
    }
    dialogueId = dialogue.id;

    await db.dialogueMessage.create({
      data: {
        dialogueId: dialogue.id,
        role: "user",
        content: body.message,
        channel: "web",
      },
    });
  } catch (err: any) {
    console.error("[pm-chat] persist user message error:", err?.message ?? err);
    // continue — don't block bridge call on db failure
  }

  try {
    const res = await fetch(`${PM_BRIDGE_URL}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${PM_BRIDGE_SECRET}`,
      },
      body: JSON.stringify({
        token: body.token,
        message: body.message,
        history: body.history ?? [],
      }),
      // 90s timeout to handle slow Nemotron responses
      signal: AbortSignal.timeout(90_000),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[pm-chat] bridge error:", res.status, text);
      return NextResponse.json(
        { error: `bridge error ${res.status}` },
        { status: 502 }
      );
    }

    const data = (await res.json()) as BridgeReply;

    // Persist assistant reply
    if (dialogueId && data?.reply) {
      try {
        await db.dialogueMessage.create({
          data: {
            dialogueId,
            role: "assistant",
            content: data.reply,
            channel: "web",
            escalated: Boolean(data.escalated),
            ruleTriggered:
              typeof data.rule_triggered === "number"
                ? data.rule_triggered
                : null,
            ruleName: data.rule_name ?? null,
          },
        });
      } catch (err: any) {
        console.error(
          "[pm-chat] persist assistant message error:",
          err?.message ?? err
        );
      }
    }

    return NextResponse.json(data);
  } catch (err: any) {
    console.error("[pm-chat] fetch error:", err.message);
    return NextResponse.json(
      { error: err.name === "TimeoutError" ? "AI 思考時間過長，請稍後再試" : "bridge unreachable" },
      { status: 504 }
    );
  }
}
