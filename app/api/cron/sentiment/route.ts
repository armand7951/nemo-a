import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/prisma";
import { scoreRecentInteractions } from "@/server/ai/sentiment/analyzer";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const users = await db.user.findMany({ select: { id: true } });
  for (const { id } of users) {
    await scoreRecentInteractions(id).catch(console.error);
  }

  return NextResponse.json({ ok: true, ts: new Date().toISOString() });
}
