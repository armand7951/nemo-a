import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import { sendGmailReply } from "@/server/integrations/gmail/sender";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { draftId } = await req.json() as { draftId: string };
  if (!draftId) return NextResponse.json({ error: "draftId required" }, { status: 400 });

  const draft = await db.aIDraft.findUnique({
    where: { id: draftId, userId: session.user.id },
    include: { client: true },
  });
  if (!draft) return NextResponse.json({ error: "Draft not found" }, { status: 404 });

  const ctx = draft.context as Record<string, string>;

  try {
    const result = await sendGmailReply(session.user.id, {
      to: ctx.fromEmail ?? draft.client?.email ?? "",
      subject: draft.subject ?? "Re: (no subject)",
      body: draft.content,
      gmailMessageId: ctx.gmailId,
    });

    await db.aIDraft.update({
      where: { id: draftId },
      data: { status: "SENT", sentAt: new Date() },
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    console.error("[Gmail Send]", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
