import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";

const TYPE_COLORS: Record<string, string> = {
  INTERACTION: "bg-blue-500/10 text-blue-400",
  PREFERENCE: "bg-purple-500/10 text-purple-400",
  DECISION: "bg-amber-500/10 text-amber-400",
  PROPOSAL: "bg-green-500/10 text-green-400",
  FEEDBACK: "bg-red-500/10 text-red-400",
  RELATIONSHIP: "bg-pink-500/10 text-pink-400",
  SOP_EXECUTION: "bg-zinc-500/10 text-zinc-400",
};

export default async function MemoryPage() {
  const session = await auth();
  if (!session) return null;

  const [memories, totalCount] = await Promise.all([
    db.memory.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { client: { select: { name: true } } },
    }),
    db.memory.count({ where: { userId: session.user.id } }),
  ]);

  const byType = memories.reduce<Record<string, number>>((acc, m) => {
    acc[m.type] = (acc[m.type] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-xl font-semibold">組織記憶</h2>
        <p className="text-zinc-500 text-sm mt-0.5">AI 員工的長期記憶庫 · 共 {totalCount} 條</p>
      </div>

      {/* Stats */}
      {totalCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(byType).map(([type, count]) => (
            <span key={type} className={`text-xs px-3 py-1 rounded-full ${TYPE_COLORS[type] ?? "bg-zinc-500/10 text-zinc-400"}`}>
              {type} × {count}
            </span>
          ))}
        </div>
      )}

      {/* Memory list */}
      {memories.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-12 text-center">
          <p className="text-3xl mb-3">🧠</p>
          <p className="text-zinc-400 font-medium">記憶庫是空的</p>
          <p className="text-zinc-600 text-sm mt-1">
            前往客戶頁面手動新增記憶，或讓 AI 員工自動學習
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {memories.map((m) => (
            <div key={m.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm text-zinc-200 flex-1">{m.content}</p>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${TYPE_COLORS[m.type] ?? "bg-zinc-500/10 text-zinc-400"}`}>
                    {m.type}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 mt-2 text-xs text-zinc-600">
                {m.client && <span>👤 {m.client.name}</span>}
                <span>📅 {new Date(m.createdAt).toLocaleDateString("zh-TW")}</span>
                {m.source && <span>🔗 {m.source}</span>}
                <span>⭐ 重要度 {m.importance}</span>
                <span className="text-green-600">🔮 已向量化</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
