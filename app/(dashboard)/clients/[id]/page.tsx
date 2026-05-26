import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { generateProposalDraft } from "@/server/ai/agents/pm-employee";
import { evaluatePolicy } from "@/server/ai/guardrails/policy-engine";

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return null;
  const { id } = await params;

  const client = await db.client.findFirst({
    where: { id, userId: session.user.id },
    include: {
      memories: { orderBy: { createdAt: "desc" }, take: 10 },
      interactions: { orderBy: { occurredAt: "desc" }, take: 10 },
      drafts: { orderBy: { createdAt: "desc" }, take: 5, include: { employee: true } },
    },
  });
  if (!client) notFound();

  async function generateProposal(formData: FormData) {
    "use server";
    const sess = await auth();
    if (!sess) return;
    const brief = formData.get("brief") as string;
    const content = await generateProposalDraft({
      client: client!,
      projectBrief: brief,
      userId: sess.user.id,
    });
    const policy = evaluatePolicy({ type: "PROPOSAL", content, subject: "提案草稿" }, client!);
    await db.aIDraft.create({
      data: {
        userId: sess.user.id,
        clientId: client!.id,
        type: "PROPOSAL",
        subject: `提案：${brief.slice(0, 40)}`,
        content,
        status: "PENDING",
        context: { policyReason: policy.reason, riskLevel: policy.riskLevel },
      },
    });
    revalidatePath(`/clients/${client!.id}`);
    revalidatePath("/inbox");
  }

  async function addMemory(formData: FormData) {
    "use server";
    const sess = await auth();
    if (!sess) return;
    const content = formData.get("content") as string;
    await db.memory.create({
      data: {
        userId: sess.user.id,
        clientId: client!.id,
        type: "INTERACTION",
        content,
        source: "manual",
      },
    });
    revalidatePath(`/clients/${client!.id}`);
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold">{client.name}</h2>
          <p className="text-zinc-400">{client.company ?? ""} {client.email ? `· ${client.email}` : ""}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
          client.status === "VIP" ? "bg-purple-500/20 text-purple-300" :
          client.status === "ACTIVE" ? "bg-green-500/20 text-green-300" :
          "bg-zinc-500/20 text-zinc-300"
        }`}>{client.status}</span>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Left: Memory Timeline */}
        <div className="space-y-4">
          <h3 className="font-medium text-zinc-200">🧠 記憶時間軸</h3>
          <form action={addMemory} className="flex gap-2">
            <input name="content" placeholder="新增記憶..." required
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-green-500" />
            <button type="submit" className="px-3 py-2 bg-zinc-700 hover:bg-zinc-600 text-sm rounded-lg transition-colors">
              +
            </button>
          </form>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {client.memories.length === 0 ? (
              <p className="text-sm text-zinc-500 text-center py-4">尚無記憶</p>
            ) : (
              client.memories.map((m) => (
                <div key={m.id} className="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
                  <p className="text-sm text-zinc-300">{m.content}</p>
                  <p className="text-xs text-zinc-600 mt-1">
                    {m.type} · {new Date(m.createdAt).toLocaleDateString("zh-TW")}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: AI Actions + Drafts */}
        <div className="space-y-4">
          <h3 className="font-medium text-zinc-200">⚡ AI 操作</h3>
          <form action={generateProposal} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3">
            <p className="text-sm text-zinc-400">AI PM：生成提案草稿</p>
            <textarea name="brief" placeholder="描述專案需求..." required rows={3}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-green-500 resize-none" />
            <button type="submit"
              className="w-full py-2 bg-green-600 hover:bg-green-500 text-white text-sm font-medium rounded-lg transition-colors">
              🤖 生成提案草稿
            </button>
          </form>

          <div className="space-y-2">
            <p className="text-sm text-zinc-500">最近草稿</p>
            {client.drafts.map((draft) => (
              <div key={draft.id} className="flex items-center justify-between bg-zinc-900/50 border border-zinc-800 rounded-lg px-3 py-2">
                <span className="text-sm truncate">{draft.subject ?? draft.type}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ml-2 shrink-0 ${
                  draft.status === "PENDING" ? "bg-amber-500/10 text-amber-400" :
                  draft.status === "APPROVED" || draft.status === "SENT" ? "bg-green-500/10 text-green-400" :
                  "bg-red-500/10 text-red-400"
                }`}>{draft.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
