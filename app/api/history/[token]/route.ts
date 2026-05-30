import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  if (!token) {
    return NextResponse.json({ messages: [] });
  }

  try {
    const dialogue = await db.dialogue.findUnique({
      where: { token },
      include: {
        messages: {
          orderBy: { ts: "asc" },
          take: 200,
        },
      },
    });

    if (!dialogue) {
      return NextResponse.json({ messages: [] });
    }

    const messages = dialogue.messages.map((m) => ({
      role: m.role,
      content: m.content,
      ts: m.ts.getTime(),
      escalated: m.escalated,
      rule: m.ruleName ?? undefined,
      fromArmand: m.fromArmand,
    }));

    return NextResponse.json({ messages });
  } catch (err: any) {
    console.error("[history] db error:", err?.message ?? err);
    return NextResponse.json({ messages: [] });
  }
}
