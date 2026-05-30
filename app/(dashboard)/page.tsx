import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

// Fetch live PM v2 escalations from the bridge (via internal API)
async function fetchDecisions() {
  const PM_BRIDGE_URL = process.env.PM_BRIDGE_URL;
  const PM_BRIDGE_SECRET = process.env.PM_BRIDGE_SECRET;
  if (!PM_BRIDGE_URL || !PM_BRIDGE_SECRET) return { items: [] };
  try {
    const res = await fetch(`${PM_BRIDGE_URL}/pending`, {
      headers: { Authorization: `Bearer ${PM_BRIDGE_SECRET}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return { items: [] };
    return await res.json();
  } catch {
    return { items: [] };
  }
}

const STAGE_LABEL: Record<string, { label: string; color: string }> = {
  INQUIRY:     { label: "詢問中", color: "text-blue-400 bg-blue-500/10" },
  PROPOSAL:    { label: "提案",   color: "text-purple-400 bg-purple-500/10" },
  NEGOTIATION: { label: "談判",   color: "text-amber-400 bg-amber-500/10" },
  CONTRACTED:  { label: "簽約",   color: "text-green-400 bg-green-500/10" },
  EXECUTING:   { label: "執行中", color: "text-cyan-400 bg-cyan-500/10" },
  COMPLETED:   { label: "完成",   color: "text-zinc-400 bg-zinc-500/10" },
  CANCELLED:   { label: "取消",   color: "text-red-400 bg-red-500/10" },
};

const RULE_EMOJI: Record<string, string> = {
  money: "💰", timeline: "📅", contract: "📜",
  complaint: "😤", refund: "🚫", "first-contact": "👋",
  nda: "🔐", unknown: "❓", "stakeholder-change": "👥",
  competitor: "🏢", meeting: "🤝", portfolio: "📂",
  referral: "🎁", "knowledge-gap": "📭",
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session) return null;
  const userId = session.user.id;

  const [
    totalClients,
    activeClients,
    activeProjects,
    completedProjects,
    recentClients,
    recentProjects,
    decisionsData,
  ] = await Promise.all([
    db.client.count({ where: { userId } }),
    db.client.count({ where: { userId, status: { in: ["ACTIVE", "VIP"] } } }),
    db.project.count({
      where: { userId, stage: { notIn: ["COMPLETED", "CANCELLED"] } },
    }),
    db.project.count({ where: { userId, stage: "COMPLETED" } }),
    db.client.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, name: true, company: true, createdAt: true, sourceType: true },
    }),
    db.project.findMany({
      where: { userId, stage: { notIn: ["COMPLETED", "CANCELLED"] } },
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: { client: { select: { name: true } } },
    }),
    fetchDecisions(),
  ]);

  const decisions = (decisionsData.items ?? []) as Array<{
    esc_id: string;
    client_name: string;
    rule: number;
    rule_name: string;
    user_msg: string;
    status: string;
    created_at: string;
  }>;
  const pendingDecisions = decisions.filter((d) => d.status === "pending");

  const projectValue = await db.project.aggregate({
    where: { userId, stage: { notIn: ["CANCELLED"] } },
    _sum: { value: true },
  });

  const totalValue = projectValue._sum.value ?? 0;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold">客戶案件總覽</h2>
          <p className="text-zinc-500 text-sm mt-0.5">
            {new Date().toLocaleDateString("zh-TW", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {pendingDecisions.length > 0 && (
            <Link
              href="/decisions"
              className="bg-red-500/10 border border-red-500/30 text-red-400 px-3 py-1.5 rounded-full hover:bg-red-500/20 flex items-center gap-1.5 transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
              {pendingDecisions.length} 個決策待你處理
            </Link>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="總客戶" value={totalClients} sub={`${activeClients} 活躍`} icon="👥" />
        <KpiCard label="進行中案件" value={activeProjects} sub={`${completedProjects} 已完成`} icon="📋" />
        <KpiCard label="待決策" value={pendingDecisions.length} sub="PM 已升級" icon="🛡️" urgent={pendingDecisions.length > 0} />
        <KpiCard label="案件總額" value={`NT$${(totalValue / 10000).toFixed(0)}萬`} sub="進行中" icon="💰" />
      </div>

      {/* Pending Decisions */}
      {pendingDecisions.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-zinc-200 flex items-center gap-2">
              <span>🛡️</span> PM 決策待處理
            </h3>
            <Link href="/decisions" className="text-xs text-green-400 hover:text-green-300">
              全部 →
            </Link>
          </div>
          <div className="space-y-2">
            {pendingDecisions.slice(0, 4).map((d) => (
              <Link
                key={d.esc_id}
                href={`/decisions/${d.esc_id}`}
                className="block bg-zinc-900 border border-red-500/30 hover:border-red-400/50 rounded-xl p-4 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-zinc-200">{d.client_name}</span>
                      <span className="text-xs bg-red-500/10 text-red-400 px-2 py-0.5 rounded-full">
                        {RULE_EMOJI[d.rule_name] ?? "❓"} #{d.rule} {d.rule_name}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-400 mt-1.5 line-clamp-1">💬 {d.user_msg}</p>
                  </div>
                  <span className="text-xs text-zinc-500 shrink-0">
                    {new Date(d.created_at).toLocaleString("zh-TW", {
                      month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
                    })}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Two columns: Active Projects + Recent Clients */}
      <div className="grid grid-cols-2 gap-6">
        {/* Active Projects */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-zinc-200 flex items-center gap-2">
              <span>📋</span> 進行中案件
            </h3>
            <Link href="/projects" className="text-xs text-green-400 hover:text-green-300">
              看板 →
            </Link>
          </div>
          {recentProjects.length === 0 ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 text-center text-zinc-500 text-sm">
              還沒有進行中的案件
              <p className="text-xs text-zinc-600 mt-1">前往 /projects 建立第一個</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentProjects.map((p) => {
                const stage = STAGE_LABEL[p.stage] ?? { label: p.stage, color: "text-zinc-400 bg-zinc-500/10" };
                return (
                  <Link
                    key={p.id}
                    href={`/projects/${p.id}`}
                    className="block bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl p-3 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{p.title}</p>
                        <p className="text-xs text-zinc-500 truncate">
                          {p.client.name}
                          {p.value ? ` · NT$${(p.value / 10000).toFixed(0)}萬` : ""}
                        </p>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${stage.color}`}>
                        {stage.label}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Clients */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-zinc-200 flex items-center gap-2">
              <span>👥</span> 最近客戶
            </h3>
            <Link href="/clients" className="text-xs text-green-400 hover:text-green-300">
              全部 →
            </Link>
          </div>
          {recentClients.length === 0 ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 text-center text-zinc-500 text-sm">
              還沒有客戶
              <p className="text-xs text-zinc-600 mt-1">客戶從 /chat/[token] 進來會自動建檔</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentClients.map((c) => (
                <Link
                  key={c.id}
                  href={`/clients/${c.id}`}
                  className="flex items-center justify-between bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl p-3 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{c.name}</p>
                    <p className="text-xs text-zinc-500 truncate">
                      {c.company ?? "—"} ·{" "}
                      {c.sourceType === "LINE" ? "💬 LINE" : c.sourceType === "BUSINESS_CARD" ? "📇 名片" : c.sourceType === "EMAIL" ? "📧 Email" : "✏️ 手動"}
                    </p>
                  </div>
                  <span className="text-xs text-zinc-600 shrink-0">
                    {new Date(c.createdAt).toLocaleDateString("zh-TW", { month: "2-digit", day: "2-digit" })}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Footer hint */}
      <div className="text-xs text-zinc-600 text-center py-4 border-t border-zinc-900">
        客戶在{" "}
        <code className="bg-zinc-800 px-1 py-0.5 rounded">/chat/[token]</code>{" "}
        跟 PM 對話 · 重要決策升級到{" "}
        <Link href="/decisions" className="text-green-400 hover:underline">PM 決策</Link>{" "}
        ·{" "}
        每個案件追蹤在{" "}
        <Link href="/projects" className="text-green-400 hover:underline">案件看板</Link>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  icon,
  urgent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: string;
  urgent?: boolean;
}) {
  return (
    <div
      className={`border rounded-xl p-4 ${
        urgent
          ? "border-red-500/30 bg-red-500/5 ring-1 ring-red-500/20"
          : "border-zinc-800 bg-zinc-900"
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xl">{icon}</span>
        {urgent && <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />}
      </div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-zinc-500 mt-1">{label}</p>
      {sub && <p className="text-xs text-zinc-600 mt-0.5">{sub}</p>}
    </div>
  );
}
