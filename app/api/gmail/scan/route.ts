import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getGmailAccessToken } from "@/server/integrations/gmail/token";
import { listUnreadEmails } from "@/server/integrations/gmail/reader";
import { processEmail } from "@/server/integrations/gmail/agent";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    // Get Gmail access token (auto-refresh if expired)
    const accessToken = await getGmailAccessToken(userId);

    // List unread emails
    const emails = await listUnreadEmails(accessToken, 8);

    if (emails.length === 0) {
      return NextResponse.json({ scanned: 0, drafted: 0, message: "收件匣沒有未讀郵件" });
    }

    // Process each email
    const results = await Promise.allSettled(
      emails.map((email) => processEmail(userId, email))
    );

    let drafted = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const r of results) {
      if (r.status === "fulfilled") {
        if (r.value.drafted) drafted++;
        else skipped++;
      } else {
        errors.push(r.reason?.message ?? "unknown error");
      }
    }

    return NextResponse.json({
      scanned: emails.length,
      drafted,
      skipped,
      errors: errors.length > 0 ? errors : undefined,
      message: `掃描 ${emails.length} 封郵件，生成 ${drafted} 份草稿`,
    });
  } catch (err: any) {
    console.error("[Gmail Scan]", err);
    return NextResponse.json(
      { error: err.message ?? "Gmail scan failed" },
      { status: 500 }
    );
  }
}
