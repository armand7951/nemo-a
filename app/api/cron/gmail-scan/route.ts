import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/prisma";
import { getGmailAccessToken } from "@/server/integrations/gmail/token";
import { listUnreadEmails } from "@/server/integrations/gmail/reader";
import { processEmail } from "@/server/integrations/gmail/agent";

export async function GET(req: NextRequest) {
  // Verify Vercel cron secret
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get all users who have Gmail connected (have a google Account record)
  const accounts = await db.account.findMany({
    where: { provider: "google" },
    select: { userId: true },
    distinct: ["userId"],
  });

  const results = [];
  for (const { userId } of accounts) {
    try {
      const accessToken = await getGmailAccessToken(userId);
      const emails = await listUnreadEmails(accessToken, 5);
      let drafted = 0;
      for (const email of emails) {
        const r = await processEmail(userId, email);
        if (r.drafted) drafted++;
      }
      results.push({ userId, scanned: emails.length, drafted });
    } catch (e: any) {
      results.push({ userId, error: e.message });
    }
  }

  return NextResponse.json({ ok: true, results, ts: new Date().toISOString() });
}
