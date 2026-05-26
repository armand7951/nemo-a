import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/prisma";
import { generateFollowUpDrafts } from "@/server/ai/followup/scheduler";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Run for all users
  const users = await db.user.findMany({ select: { id: true } });
  const results = [];
  for (const { id } of users) {
    try {
      const created = await generateFollowUpDrafts(id);
      results.push({ userId: id, created });
    } catch (e: any) {
      results.push({ userId: id, error: e.message });
    }
  }

  return NextResponse.json({ ok: true, results, ts: new Date().toISOString() });
}
