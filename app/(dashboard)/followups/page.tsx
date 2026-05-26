import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export default async function FollowUpsPage() {
  const session = await auth();
  if (!session) return null;

  const pending = await db.aIDraft.findMany({
    where: { userId: session.user.id, type: "EMAIL_FOLLOWUP", status: "PENDING" },
    orderBy: { createdAt: "desc" },
    include: { client: true },
    take: 20,
  });

  const recent = await db.aIDraft.findMany({
    where: { userId: session.user.id, type: "EMAIL_FOLLOWUP", status: { not: "PENDING" } },
    orderBy: { createdAt: "desc" },
    include: { client: true },
    take: 10,
  });

  // Manual trigger action
  async function triggerFollowUp(_: FormData) {
    "use server";
    const { generateFollowUpDrafts } = await import("@/server/ai/followup/scheduler");
    const sess = await (await import("@/lib/auth")).auth();
    if (!sess?.user?.id) return;
    await generateFollowUpDrafts(sess.user.id);
    revalidatePath("/followups");
    revalidatePath("/inbox");
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold">Follow-up 排程</h2>
          <p className="text-zinc-500 text-sm mt-0.5">
            Rita AI 自動追蹤客戶關係 ·
            待處理：<span className="text-amber-400 font-medium">{pending.length}</span> 封
          </p>
        </div>
        <form action={triggerFollowUp}>
          <button className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium rounded-lg transition-colors">
            🔔 立即生成跟進信
          </button>
        </form>
      </div>

      {pending.length === 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center text-zinc-500">
          <p className="text-2xl mb-2">🎉</p>
          <p>所有客戶關係都在良好狀態</p>
          <p className="text-xs mt-2 text-zinc-600">系統每天早上 9 點自動檢查，或點上方按鈕立即執行</p>
        </div>
      )}

      <div className="space-y-3">
        {pending.map((draft) => {
          const ctx = draft.context as any;
          return (
            <div key={draft.id} className="bg-zinc-900 border border-purple-500/30 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">{draft.subject}</p>
                  <p className="text-xs text-zinc-500">
                    👤 {draft.client?.name} ·
                    上次聯絡 {ctx?.daysSinceLastContact ?? "?"} 天前 ·
                    {ctx?.memoriesUsed > 0 && `🧠 ${ctx.memoriesUsed} 條記憶`}
                  </p>
                </div>
                <span className="text-xs text-zinc-600">{new Date(draft.createdAt).toLocaleDateString("zh-TW")}</span>
              </div>
              <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-zinc-300 whitespace-pre-wrap max-h-32 overflow-y-auto">
                {draft.content}
              </div>
              <p className="text-xs text-zinc-600">→ 前往 <a href="/inbox" className="text-blue-400 hover:underline">Inbox</a> 審核並送出</p>
            </div>
          );
        })}
      </div>

      {recent.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-zinc-500 mb-2">近期已處理</h3>
          <div className="space-y-1">
            {recent.map((draft) => (
              <div key={draft.id} className="flex items-center justify-between bg-zinc-900/50 border border-zinc-800/50 rounded-lg px-3 py-2">
                <span className="text-sm text-zinc-400">{draft.subject}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  draft.status === "SENT" ? "bg-green-500/10 text-green-400" : "bg-zinc-500/10 text-zinc-400"
                }`}>{draft.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
