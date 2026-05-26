import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { sendGmailReply } from "@/server/integrations/gmail/sender";
import GmailScanButton from "./GmailScanButton";

export default async function InboxPage() {
  const session = await auth();
  if (!session) return null;

  const drafts = await db.aIDraft.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { client: true, employee: true },
  });

  const pending = drafts.filter((d) => d.status === "PENDING");
  const done = drafts.filter((d) => d.status !== "PENDING");

  async function approveDraft(draftId: string, _formData: FormData) {
    "use server";
    const session = await auth();
    if (!session?.user?.id) return;

    const draft = await db.aIDraft.findUnique({
      where: { id: draftId, userId: session.user.id },
      include: { client: true },
    });
    if (!draft) return;

    const isEmail =
      draft.type === "EMAIL_REPLY" || draft.type === "EMAIL_FOLLOWUP";

    if (isEmail) {
      const ctx = draft.context as Record<string, string>;
      try {
        await sendGmailReply(session.user.id, {
          to: ctx.fromEmail ?? draft.client?.email ?? "",
          subject: draft.subject ?? "Re: (no subject)",
          body: draft.content,
          gmailMessageId: ctx.gmailId,
        });
        await db.aIDraft.update({
          where: { id: draftId },
          data: { status: "SENT", sentAt: new Date() },
        });
      } catch (err: any) {
        console.error("[approveDraft] Gmail send failed:", err.message);
        // Fall back to APPROVED so the draft is not left pending
        await db.aIDraft.update({
          where: { id: draftId },
          data: { status: "APPROVED", approvedAt: new Date() },
        });
      }
    } else {
      await db.aIDraft.update({
        where: { id: draftId },
        data: { status: "APPROVED", approvedAt: new Date() },
      });
    }

    revalidatePath("/inbox");
    revalidatePath("/");
  }

  async function rejectDraft(draftId: string, _formData: FormData) {
    "use server";
    await db.aIDraft.update({
      where: { id: draftId },
      data: { status: "REJECTED", rejectedAt: new Date() },
    });
    revalidatePath("/inbox");
    revalidatePath("/");
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold">AI Inbox</h2>
          <p className="text-zinc-500 text-sm">
            待審核：<span className="text-amber-400 font-medium">{pending.length}</span> 封
          </p>
        </div>
        {/* Gmail Scan Button — client component */}
        <GmailScanButton />
      </div>

      {pending.length === 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center text-zinc-500">
          <p className="text-2xl mb-2">✅</p>
          <p>所有草稿已處理完畢</p>
          <p className="text-xs mt-2 text-zinc-600">點「掃描 Gmail」讓 AI 讀取最新郵件</p>
        </div>
      )}

      <div className="space-y-4">
        {pending.map((draft) => {
          const ctx = draft.context as any;
          return (
            <div key={draft.id} className="bg-zinc-900 border border-amber-500/30 rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full">
                      {draft.type}
                    </span>
                    {ctx?.riskLevel && (
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        ctx.riskLevel === "HIGH" ? "bg-red-500/10 text-red-400" :
                        ctx.riskLevel === "MEDIUM" ? "bg-amber-500/10 text-amber-400" :
                        "bg-green-500/10 text-green-400"
                      }`}>
                        {ctx.riskLevel} risk
                      </span>
                    )}
                    <span className="text-xs text-zinc-500">{draft.employee?.name ?? "AI Agent"}</span>
                    {ctx?.memoriesUsed > 0 && (
                      <span className="text-xs text-zinc-600">🧠 {ctx.memoriesUsed} 條記憶</span>
                    )}
                  </div>
                  {draft.subject && (
                    <p className="font-medium mt-1">{draft.subject}</p>
                  )}
                  <p className="text-sm text-zinc-400">
                    收件人：{draft.client?.name}{draft.client?.email ? ` <${draft.client.email}>` : ""}
                  </p>
                  {ctx?.policyReason && (
                    <p className="text-xs text-zinc-600 mt-0.5">🛡 {ctx.policyReason}</p>
                  )}
                </div>
                <span className="text-xs text-zinc-600 shrink-0">
                  {new Date(draft.createdAt).toLocaleString("zh-TW")}
                </span>
              </div>

              <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 text-sm text-zinc-300 whitespace-pre-wrap max-h-48 overflow-y-auto">
                {draft.content}
              </div>

              <div className="flex gap-2">
                <form action={approveDraft.bind(null, draft.id)}>
                  <button className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white text-sm font-medium rounded-lg transition-colors">
                    {draft.type === "EMAIL_REPLY" || draft.type === "EMAIL_FOLLOWUP"
                      ? "✉️ 核准送出"
                      : "✅ 核准"}
                  </button>
                </form>
                <form action={rejectDraft.bind(null, draft.id)}>
                  <button className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-white text-sm font-medium rounded-lg transition-colors">
                    ❌ 拒絕
                  </button>
                </form>
              </div>
            </div>
          );
        })}
      </div>

      {done.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-zinc-500 mb-2">已處理</h3>
          <div className="space-y-2">
            {done.slice(0, 5).map((draft) => (
              <div key={draft.id} className="flex items-center justify-between bg-zinc-900/50 border border-zinc-800/50 rounded-lg px-4 py-3">
                <span className="text-sm text-zinc-400">{draft.subject ?? draft.type}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  draft.status === "SENT" || draft.status === "APPROVED"
                    ? "bg-green-500/10 text-green-400"
                    : "bg-red-500/10 text-red-400"
                }`}>
                  {draft.status === "SENT"
                    ? "✉️ SENT"
                    : draft.status === "APPROVED"
                    ? "✅ APPROVED"
                    : draft.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
