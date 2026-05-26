import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await auth();
  if (!session) return null;
  const userId = session.user.id;

  const [clientCount, pendingDrafts, memoryCount, recentDrafts] = await Promise.all([
    db.client.count({ where: { userId, status: "ACTIVE" } }),
    db.aIDraft.count({ where: { userId, status: "PENDING" } }),
    db.memory.count({ where: { userId } }),
    db.aIDraft.findMany({
      where: { userId, status: "PENDING" },
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { client: true, employee: true },
    }),
  ]);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-xl font-semibold">今日摘要</h2>
        <p className="text-zinc-500 text-sm mt-0.5">
          {new Date().toLocaleDateString("zh-TW", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="活躍客戶" value={clientCount} icon="👥" color="blue" />
        <StatCard label="待審核草稿" value={pendingDrafts} icon="📥" color="amber" urgent={pendingDrafts > 0} />
        <StatCard label="組織記憶條目" value={memoryCount} icon="🧠" color="green" />
      </div>

      {/* Pending Drafts */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-medium text-zinc-200">待審核草稿</h3>
          <Link href="/inbox" className="text-xs text-green-400 hover:text-green-300">
            查看全部 →
          </Link>
        </div>
        {recentDrafts.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 text-center text-zinc-500 text-sm">
            目前沒有待審核的草稿 ✓
          </div>
        ) : (
          <div className="space-y-2">
            {recentDrafts.map((draft) => (
              <Link
                key={draft.id}
                href="/inbox"
                className="flex items-center justify-between bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl p-4 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">{draft.type === "EMAIL_REPLY" ? "📧" : draft.type === "PROPOSAL" ? "📝" : "🔔"}</span>
                  <div>
                    <p className="text-sm font-medium">{draft.subject ?? draft.type}</p>
                    <p className="text-xs text-zinc-500">
                      {draft.client?.name ?? "未知客戶"} · {draft.employee?.name ?? "AI Agent"}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full">
                    待審核
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label, value, icon, color, urgent,
}: {
  label: string; value: number; icon: string;
  color: "blue" | "amber" | "green"; urgent?: boolean;
}) {
  const colors = {
    blue: "border-blue-500/20 bg-blue-500/5",
    amber: "border-amber-500/20 bg-amber-500/5",
    green: "border-green-500/20 bg-green-500/5",
  };
  return (
    <div className={`border rounded-xl p-4 ${colors[color]} ${urgent ? "ring-1 ring-amber-500/30" : ""}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xl">{icon}</span>
        {urgent && <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />}
      </div>
      <p className="text-3xl font-bold">{value}</p>
      <p className="text-xs text-zinc-500 mt-1">{label}</p>
    </div>
  );
}
