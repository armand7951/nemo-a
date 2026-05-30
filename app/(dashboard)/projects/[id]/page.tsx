import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import { ProjectStage } from "@prisma/client";

export const dynamic = "force-dynamic";

interface BridgeEscalation {
  esc_id: string;
  token: string;
  client_name: string;
  user_msg: string;
  rule: number;
  rule_name: string;
  pm_brief: string;
  created_at: string;
  status: string;
  action?: string;
  armand_note?: string;
  client_reply?: string;
  resolved_at?: string;
}

const RULE_EMOJI: Record<string, string> = {
  money: "💰", timeline: "📅", contract: "📜",
  complaint: "😤", refund: "🚫", "first-contact": "👋",
  nda: "🔐", unknown: "❓", "stakeholder-change": "👥",
  competitor: "🏢", meeting: "🤝", portfolio: "📂",
  referral: "🎁", "knowledge-gap": "📭",
};

async function fetchBridgeEscalations(clientName: string): Promise<BridgeEscalation[]> {
  const PM_BRIDGE_URL = process.env.PM_BRIDGE_URL;
  const PM_BRIDGE_SECRET = process.env.PM_BRIDGE_SECRET;
  if (!PM_BRIDGE_URL || !PM_BRIDGE_SECRET) return [];
  try {
    const res = await fetch(`${PM_BRIDGE_URL}/pending`, {
      headers: { Authorization: `Bearer ${PM_BRIDGE_SECRET}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const items = (data.items ?? []) as BridgeEscalation[];
    // Filter by client_name (loose match — handles client_xxx token-based names)
    return items.filter(
      (e) =>
        e.client_name === clientName ||
        e.client_name?.includes(clientName) ||
        clientName?.includes(e.client_name)
    );
  } catch {
    return [];
  }
}

const STAGE_CONFIG: Record<
  ProjectStage,
  { label: string; badge: string; ring: string }
> = {
  INQUIRY: {
    label: "詢問中",
    badge: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
    ring: "ring-blue-500/40",
  },
  PROPOSAL: {
    label: "提案",
    badge: "bg-purple-500/10 text-purple-400 border border-purple-500/20",
    ring: "ring-purple-500/40",
  },
  NEGOTIATION: {
    label: "談判",
    badge: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
    ring: "ring-amber-500/40",
  },
  CONTRACTED: {
    label: "簽約",
    badge: "bg-green-500/10 text-green-400 border border-green-500/20",
    ring: "ring-green-500/40",
  },
  EXECUTING: {
    label: "執行中",
    badge: "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20",
    ring: "ring-cyan-500/40",
  },
  COMPLETED: {
    label: "完成",
    badge: "bg-zinc-500/10 text-zinc-400 border border-zinc-500/20",
    ring: "ring-zinc-500/40",
  },
  CANCELLED: {
    label: "取消",
    badge: "bg-red-500/10 text-red-400 border border-red-500/20",
    ring: "ring-red-500/40",
  },
};

const ALL_STAGES: ProjectStage[] = [
  "INQUIRY",
  "PROPOSAL",
  "NEGOTIATION",
  "CONTRACTED",
  "EXECUTING",
  "COMPLETED",
  "CANCELLED",
];

const STAGE_ORDER: Record<ProjectStage, number> = {
  INQUIRY: 0,
  PROPOSAL: 1,
  NEGOTIATION: 2,
  CONTRACTED: 3,
  EXECUTING: 4,
  COMPLETED: 5,
  CANCELLED: 6,
};

const INTERACTION_TYPE_LABELS: Record<string, string> = {
  EMAIL: "Email",
  CALL: "通話",
  MEETING: "會議",
  SLACK: "Slack",
  NOTE: "備註",
  LINE: "LINE",
  BUSINESS_CARD: "名片",
};

function formatValue(value: number | null | undefined, currency: string | null | undefined) {
  if (!value) return null;
  const c = currency ?? "TWD";
  return new Intl.NumberFormat("zh-TW", {
    style: "currency",
    currency: c,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session) return null;
  const { id } = await params;

  const project = await db.project.findFirst({
    where: { id, userId: session.user.id },
    include: {
      client: {
        select: {
          id: true,
          name: true,
          email: true,
          company: true,
          status: true,
        },
      },
      interactions: {
        orderBy: { occurredAt: "desc" },
        take: 20,
      },
    },
  });
  if (!project) notFound();

  // Recent AI drafts for this client
  const recentDrafts = await db.aIDraft.findMany({
    where: { clientId: project.clientId, userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: {
      id: true,
      type: true,
      subject: true,
      status: true,
      createdAt: true,
    },
  });

  // PM v2 bridge escalations for this client (live from local bridge)
  const escalations = await fetchBridgeEscalations(project.client.name);
  const pendingEscalations = escalations.filter((e) => e.status === "pending");
  const resolvedEscalations = escalations.filter((e) => e.status === "resolved");

  async function updateProjectStage(projectId: string, formData: FormData) {
    "use server";
    const sess = await auth();
    if (!sess) return;
    const stage = formData.get("stage") as ProjectStage;
    await db.project.update({
      where: { id: projectId, userId: sess.user.id },
      data: {
        stage,
        ...(stage === "COMPLETED" ? { completedAt: new Date() } : {}),
      },
    });
    revalidatePath(`/projects/${projectId}`);
    revalidatePath("/projects");
  }

  const boundUpdateStage = updateProjectStage.bind(null, project.id);

  const currentStageIndex = STAGE_ORDER[project.stage];
  const val = formatValue(project.value, project.currency);
  const stageCfg = STAGE_CONFIG[project.stage];

  const daysSinceCreated = Math.floor(
    (Date.now() - new Date(project.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      {/* Back */}
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        返回案件列表
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-2xl font-bold text-zinc-100 leading-tight">{project.title}</h2>
            <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${stageCfg.badge}`}>
              {stageCfg.label}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-1.5 text-sm text-zinc-500">
            <Link
              href={`/clients/${project.client.id}`}
              className="hover:text-zinc-300 transition-colors cursor-pointer"
            >
              {project.client.name}
              {project.client.company ? ` · ${project.client.company}` : ""}
            </Link>
            <span>·</span>
            <span>{daysSinceCreated} 天前建立</span>
            {val && (
              <>
                <span>·</span>
                <span className="text-green-400 font-medium">{val}</span>
              </>
            )}
          </div>
          {project.description && (
            <p className="mt-3 text-sm text-zinc-400 leading-relaxed max-w-2xl">
              {project.description}
            </p>
          )}
        </div>
      </div>

      {/* Stage Pipeline */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
        <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-4">案件進度</p>
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {ALL_STAGES.filter((s) => s !== "CANCELLED").map((stage, idx, arr) => {
            const cfg = STAGE_CONFIG[stage];
            const stageIdx = STAGE_ORDER[stage];
            const isCurrent = stage === project.stage;
            const isPast = stageIdx < currentStageIndex && project.stage !== "CANCELLED";
            return (
              <div key={stage} className="flex items-center gap-1 shrink-0">
                <div
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    isCurrent
                      ? `ring-2 ${cfg.ring} ${cfg.badge}`
                      : isPast
                      ? "bg-zinc-800/60 text-zinc-500"
                      : "bg-zinc-800/30 text-zinc-600"
                  }`}
                >
                  {isPast && (
                    <svg className="w-3 h-3 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                  {cfg.label}
                </div>
                {idx < arr.length - 1 && (
                  <svg className="w-3 h-3 text-zinc-700 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                )}
              </div>
            );
          })}
          {/* Cancelled indicator */}
          {project.stage === "CANCELLED" && (
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ring-2 ${STAGE_CONFIG.CANCELLED.ring} ${STAGE_CONFIG.CANCELLED.badge}`}>
              {STAGE_CONFIG.CANCELLED.label}
            </div>
          )}
        </div>
      </div>

      {/* PM Escalations for this client (HIGH visibility — top of page) */}
      {(pendingEscalations.length > 0 || resolvedEscalations.length > 0) && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
            <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
              <span>🛡️</span> PM 決策事件
              {pendingEscalations.length > 0 && (
                <span className="text-xs bg-red-500/10 text-red-400 px-2 py-0.5 rounded-full ml-1 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                  {pendingEscalations.length} 個待決策
                </span>
              )}
            </h3>
            <span className="text-xs text-zinc-500">
              共 {escalations.length} 筆 · {resolvedEscalations.length} 已處理
            </span>
          </div>
          <div className="divide-y divide-zinc-800/60">
            {[...pendingEscalations, ...resolvedEscalations].slice(0, 8).map((esc) => {
              const isPending = esc.status === "pending";
              const ruleEmoji = RULE_EMOJI[esc.rule_name] ?? "❓";
              return (
                <Link
                  key={esc.esc_id}
                  href={`/decisions/${esc.esc_id}`}
                  className={`block px-5 py-4 hover:bg-zinc-800/40 transition-colors ${
                    isPending ? "bg-red-500/5" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full ${
                            isPending
                              ? "bg-red-500/10 text-red-400 border border-red-500/20"
                              : "bg-green-500/10 text-green-400 border border-green-500/20"
                          }`}
                        >
                          {ruleEmoji} #{esc.rule} {esc.rule_name}
                        </span>
                        {isPending ? (
                          <span className="text-xs text-amber-400 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                            待你決策
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-500">
                            ✅ {esc.action ?? "已處理"}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-zinc-300 mt-1.5 line-clamp-1">
                        💬 {esc.user_msg}
                      </p>
                      {!isPending && esc.client_reply && (
                        <p className="text-xs text-green-400/80 mt-1 line-clamp-2">
                          → {esc.client_reply}
                        </p>
                      )}
                      {isPending && esc.pm_brief && (
                        <p className="text-xs text-zinc-500 mt-1 line-clamp-1">
                          💡 {esc.pm_brief}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs text-zinc-600 block">
                        {new Date(esc.created_at).toLocaleString("zh-TW", {
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      <span className="text-[10px] text-zinc-600 mt-1 block">
                        {esc.esc_id.slice(0, 16)}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
          {pendingEscalations.length > 0 && (
            <div className="px-5 py-3 bg-zinc-900/80 border-t border-zinc-800 text-xs text-zinc-500">
              💡 客戶在{" "}
              <code className="bg-zinc-800 px-1 rounded">/chat/[token]</code>{" "}
              對話時觸發升級。點任一筆進入決策頁。
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Interactions + Details */}
        <div className="lg:col-span-2 space-y-5">
          {/* Interactions */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
              <h3 className="text-sm font-semibold text-zinc-200">互動紀錄</h3>
              <span className="text-xs text-zinc-500">{project.interactions.length} 筆</span>
            </div>
            {project.interactions.length === 0 ? (
              <div className="flex items-center justify-center h-24 text-zinc-600 text-sm">
                尚無互動紀錄
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/60">
                {project.interactions.map((interaction) => (
                  <div key={interaction.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
                            {INTERACTION_TYPE_LABELS[interaction.type] ?? interaction.type}
                          </span>
                          <span className="text-xs text-zinc-600">
                            {interaction.direction === "INBOUND" ? "收到" : "發出"}
                          </span>
                        </div>
                        {interaction.subject && (
                          <p className="text-sm text-zinc-300 font-medium">{interaction.subject}</p>
                        )}
                        <p className="text-sm text-zinc-400 mt-0.5 line-clamp-2 leading-relaxed">
                          {interaction.content}
                        </p>
                      </div>
                      <span className="text-xs text-zinc-600 shrink-0">
                        {new Date(interaction.occurredAt).toLocaleDateString("zh-TW", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Client Info */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-zinc-200 mb-3">客戶資訊</h3>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-zinc-700 flex items-center justify-center text-lg font-bold text-zinc-300 shrink-0">
                {project.client.name[0]}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-zinc-200">{project.client.name}</p>
                <p className="text-sm text-zinc-500 truncate">
                  {[project.client.company, project.client.email].filter(Boolean).join(" · ")}
                </p>
              </div>
              <Link
                href={`/clients/${project.client.id}`}
                className="text-xs text-zinc-500 hover:text-zinc-300 border border-zinc-700 hover:border-zinc-600 px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                查看客戶
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="space-y-5">
          {/* Stage Update */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-zinc-200 mb-3">更新階段</h3>
            <form action={boundUpdateStage} className="space-y-3">
              <select
                name="stage"
                defaultValue={project.stage}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-green-500 transition-colors cursor-pointer"
              >
                {ALL_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {STAGE_CONFIG[stage].label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                儲存變更
              </button>
            </form>
          </div>

          {/* Project Meta */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-200 mb-1">案件詳情</h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-500">合約金額</span>
                <span className="text-zinc-300">{val ?? "未設定"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">建立日期</span>
                <span className="text-zinc-300">
                  {new Date(project.createdAt).toLocaleDateString("zh-TW")}
                </span>
              </div>
              {project.dueDate && (
                <div className="flex justify-between">
                  <span className="text-zinc-500">截止日期</span>
                  <span className="text-zinc-300">
                    {new Date(project.dueDate).toLocaleDateString("zh-TW")}
                  </span>
                </div>
              )}
              {project.completedAt && (
                <div className="flex justify-between">
                  <span className="text-zinc-500">完成日期</span>
                  <span className="text-green-400">
                    {new Date(project.completedAt).toLocaleDateString("zh-TW")}
                  </span>
                </div>
              )}
              {project.tags.length > 0 && (
                <div className="pt-1">
                  <span className="text-zinc-500 block mb-1.5">標籤</span>
                  <div className="flex flex-wrap gap-1.5">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-400"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Recent AI Drafts */}
          {recentDrafts.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-zinc-800">
                <h3 className="text-sm font-semibold text-zinc-200">AI 草稿</h3>
              </div>
              <div className="divide-y divide-zinc-800/60">
                {recentDrafts.map((draft) => (
                  <div key={draft.id} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-zinc-300 truncate">
                        {draft.subject ?? draft.type}
                      </p>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                          draft.status === "PENDING"
                            ? "bg-amber-500/10 text-amber-400"
                            : draft.status === "APPROVED" || draft.status === "SENT"
                            ? "bg-green-500/10 text-green-400"
                            : "bg-zinc-500/10 text-zinc-400"
                        }`}
                      >
                        {draft.status === "PENDING"
                          ? "待審"
                          : draft.status === "APPROVED"
                          ? "通過"
                          : draft.status === "SENT"
                          ? "已發送"
                          : draft.status}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      {new Date(draft.createdAt).toLocaleDateString("zh-TW")}
                    </p>
                  </div>
                ))}
              </div>
              <div className="px-5 py-3 border-t border-zinc-800">
                <Link
                  href={`/clients/${project.clientId}`}
                  className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
                >
                  查看所有草稿
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
