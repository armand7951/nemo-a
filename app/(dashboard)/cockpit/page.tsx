import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

const RULE_EMOJI: Record<string, string> = {
  money: "💰", timeline: "📅", contract: "📜",
  complaint: "😤", refund: "🚫", "first-contact": "👋",
  nda: "🔐", unknown: "❓", "stakeholder-change": "👥",
  competitor: "🏢", meeting: "🤝", portfolio: "📂",
  referral: "🎁", "knowledge-gap": "📭",
};

const CHANNEL_BADGE: Record<string, { label: string; color: string }> = {
  web:  { label: "Web",  color: "bg-blue-500/10 text-blue-400" },
  line: { label: "LINE", color: "bg-green-500/10 text-green-400" },
  email:{ label: "Email", color: "bg-purple-500/10 text-purple-400" },
};

export default async function CockpitPage() {
  const session = await auth();
  if (!session) return null;

  const now = Date.now();
  const weekAgo = new Date(now - 7 * 86400000);
  const monthAgo = new Date(now - 30 * 86400000);

  const [
    weekMessages,
    weekAutoHandled,
    weekEscalated,
    pendingDecisions,
    recentMessages,
    retentionWarnings,
    pendingDecisionList,
  ] = await Promise.all([
    db.dialogueMessage.count({ where: { ts: { gte: weekAgo } } }),
    db.dialogueMessage.count({ where: { ts: { gte: weekAgo }, escalated: false } }),
    db.dialogueMessage.count({ where: { ts: { gte: weekAgo }, escalated: true } }),
    db.decision.count({ where: { status: "pending" } }),
    db.dialogueMessage.findMany({
      orderBy: { ts: "desc" },
      take: 30,
      include: {
        dialogue: {
          include: { client: { select: { id: true, name: true } } },
        },
      },
    }),
    db.decision.findMany({
      where: {
        createdAt: { gte: monthAgo },
        ruleTriggered: { in: [7, 9] },
      },
      orderBy: { createdAt: "desc" },
      include: {
        dialogue: {
          include: { client: { select: { id: true, name: true } } },
        },
      },
    }),
    db.decision.findMany({
      where: { status: "pending" },
      orderBy: { createdAt: "desc" },
      include: {
        dialogue: {
          include: { client: { select: { id: true, name: true } } },
        },
      },
    }),
  ]);

  const autoRate =
    weekMessages > 0 ? Math.round((weekAutoHandled / weekMessages) * 100) : 0;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold">Owner Cockpit</h2>
        <p className="text-zinc-500 text-sm mt-0.5">
          Real-time PM × 客戶 activity
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="本週訊息" value={weekMessages} icon="💬" />
        <KpiCard label="自動處理率" value={`${autoRate}%`} sub={`${weekAutoHandled}/${weekMessages}`} icon="🤖" />
        <KpiCard
          label="升級"
          value={weekEscalated}
          sub="本週"
          icon="🛡️"
          urgent={weekEscalated > 0}
        />
        <KpiCard
          label="待決"
          value={pendingDecisions}
          sub="pending"
          icon="⏳"
          urgent={pendingDecisions > 0}
        />
      </div>

      {/* Main grid: 2/3 activity feed + 1/3 retention warnings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent activity feed */}
        <section className="lg:col-span-2 rounded-lg border border-zinc-800 bg-zinc-900 shadow-sm">
          <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
            <h3 className="font-medium text-zinc-200 flex items-center gap-2">
              <span>📡</span> 最近活動
            </h3>
            <span className="text-xs text-zinc-500">最近 30 筆訊息</span>
          </div>
          {recentMessages.length === 0 ? (
            <div className="p-6 text-center text-sm text-zinc-500">
              還沒有對話訊息
            </div>
          ) : (
            <ul className="divide-y divide-zinc-800">
              {recentMessages.map((m) => {
                const client = m.dialogue.client;
                const name = client?.name ?? `Token: ${m.dialogue.token.slice(0, 8)}…`;
                const channel =
                  CHANNEL_BADGE[m.channel ?? m.dialogue.channel] ??
                  { label: m.channel ?? m.dialogue.channel, color: "bg-zinc-500/10 text-zinc-400" };
                const snippet = m.content.slice(0, 100);
                return (
                  <li key={m.id} className="px-4 py-3 hover:bg-zinc-800/40 transition-colors">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-medium text-zinc-200 truncate">
                          {name}
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${channel.color}`}>
                          {channel.label}
                        </span>
                        {m.ruleName && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400">
                            {RULE_EMOJI[m.ruleName] ?? "•"} #{m.ruleTriggered} {m.ruleName}
                          </span>
                        )}
                        {m.escalated && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/10 text-red-400">
                            升級
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-zinc-500 shrink-0">
                        {new Date(m.ts).toLocaleString("zh-TW", {
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-400 mt-1 line-clamp-2">
                      {snippet}
                      {m.content.length > 100 && "…"}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Retention warnings */}
        <section className="rounded-lg border border-red-500/30 bg-red-500/5 shadow-sm">
          <div className="px-4 py-3 border-b border-red-500/30 flex items-center gap-2">
            <span>⚠️</span>
            <h3 className="font-medium text-red-300">客戶留存警示</h3>
          </div>
          {retentionWarnings.length === 0 ? (
            <div className="p-6 text-center text-sm text-zinc-400">
              本月無砍價/比價事件
            </div>
          ) : (
            <ul className="divide-y divide-red-500/20">
              {retentionWarnings.map((d) => {
                const client = d.dialogue.client;
                const name = client?.name ?? `Token: ${d.dialogue.token.slice(0, 8)}…`;
                return (
                  <li key={d.id} className="px-4 py-3">
                    <Link
                      href={`/decisions/${d.escId}`}
                      className="block hover:bg-red-500/10 -mx-4 -my-3 px-4 py-3 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-zinc-200 truncate">
                          {name}
                        </span>
                        <span className="text-[10px] text-zinc-500 shrink-0">
                          {new Date(d.createdAt).toLocaleDateString("zh-TW", {
                            month: "2-digit",
                            day: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-red-300 mt-1">
                        {RULE_EMOJI[d.ruleName] ?? "⚠️"} #{d.ruleTriggered} {d.ruleName}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Bottom: Decision queue */}
      {pendingDecisionList.length > 0 && (
        <section className="rounded-lg border border-amber-500/30 bg-zinc-900 shadow-sm">
          <div className="px-4 py-3 border-b border-amber-500/30 flex items-center justify-between">
            <h3 className="font-medium text-zinc-200 flex items-center gap-2">
              <span>🛡️</span> 待決策隊列
            </h3>
            <span className="text-xs text-amber-400">
              {pendingDecisionList.length} 個待處理
            </span>
          </div>
          <ul className="divide-y divide-zinc-800">
            {pendingDecisionList.map((d) => {
              const client = d.dialogue.client;
              const name = client?.name ?? `Token: ${d.dialogue.token.slice(0, 8)}…`;
              return (
                <li key={d.id}>
                  <Link
                    href={`/decisions/${d.escId}`}
                    className="block px-4 py-3 hover:bg-zinc-800/60 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-zinc-200">
                            {name}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400">
                            {RULE_EMOJI[d.ruleName] ?? "❓"} #{d.ruleTriggered} {d.ruleName}
                          </span>
                        </div>
                        <p className="text-sm text-zinc-400 mt-1.5 line-clamp-2">
                          💬 {d.clientMessage.slice(0, 150)}
                          {d.clientMessage.length > 150 && "…"}
                        </p>
                      </div>
                      <span className="text-[10px] text-zinc-500 shrink-0">
                        {new Date(d.createdAt).toLocaleString("zh-TW", {
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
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
      className={`rounded-lg border shadow-sm p-4 ${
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
