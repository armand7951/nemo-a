import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import ProjectCreateForm from "./ProjectCreateForm";
import { ProjectStage } from "@prisma/client";

const STAGE_CONFIG: Record<
  ProjectStage,
  { label: string; color: string; badge: string; dot: string }
> = {
  INQUIRY: {
    label: "詢問中",
    color: "border-blue-500/40",
    badge: "bg-blue-500/10 text-blue-400",
    dot: "bg-blue-400",
  },
  PROPOSAL: {
    label: "提案",
    color: "border-purple-500/40",
    badge: "bg-purple-500/10 text-purple-400",
    dot: "bg-purple-400",
  },
  NEGOTIATION: {
    label: "談判",
    color: "border-amber-500/40",
    badge: "bg-amber-500/10 text-amber-400",
    dot: "bg-amber-400",
  },
  CONTRACTED: {
    label: "簽約",
    color: "border-green-500/40",
    badge: "bg-green-500/10 text-green-400",
    dot: "bg-green-400",
  },
  EXECUTING: {
    label: "執行中",
    color: "border-cyan-500/40",
    badge: "bg-cyan-500/10 text-cyan-400",
    dot: "bg-cyan-400",
  },
  COMPLETED: {
    label: "完成",
    color: "border-zinc-500/40",
    badge: "bg-zinc-500/10 text-zinc-400",
    dot: "bg-zinc-400",
  },
  CANCELLED: {
    label: "取消",
    color: "border-red-500/40",
    badge: "bg-red-500/10 text-red-400",
    dot: "bg-red-400",
  },
};

const ACTIVE_STAGES: ProjectStage[] = [
  "INQUIRY",
  "PROPOSAL",
  "NEGOTIATION",
  "CONTRACTED",
  "EXECUTING",
];
const CLOSED_STAGES: ProjectStage[] = ["COMPLETED", "CANCELLED"];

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

function daysSince(date: Date) {
  const diff = Date.now() - new Date(date).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

export default async function ProjectsPage() {
  const session = await auth();
  if (!session) return null;

  const projects = await db.project.findMany({
    where: { userId: session.user.id },
    include: {
      client: { select: { id: true, name: true, company: true } },
      _count: { select: { interactions: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  const clients = await db.client.findMany({
    where: { userId: session.user.id },
    select: { id: true, name: true, company: true },
    orderBy: { name: "asc" },
  });

  async function createProject(formData: FormData) {
    "use server";
    const sess = await auth();
    if (!sess) return;
    const title = formData.get("title") as string;
    const clientId = formData.get("clientId") as string;
    const stage = (formData.get("stage") as ProjectStage) || "INQUIRY";
    const rawValue = formData.get("value") as string;
    const description = formData.get("description") as string;
    await db.project.create({
      data: {
        userId: sess.user.id,
        clientId,
        title,
        stage,
        description: description || undefined,
        value: rawValue ? parseFloat(rawValue) : undefined,
      },
    });
    revalidatePath("/projects");
  }

  async function updateStage(projectId: string, stage: ProjectStage) {
    "use server";
    const sess = await auth();
    if (!sess) return;
    await db.project.update({
      where: { id: projectId, userId: sess.user.id },
      data: {
        stage,
        ...(stage === "COMPLETED" ? { completedAt: new Date() } : {}),
      },
    });
    revalidatePath("/projects");
  }

  // Stats
  const activeProjects = projects.filter((p) => ACTIVE_STAGES.includes(p.stage));
  const completedProjects = projects.filter((p) => p.stage === "COMPLETED");
  const totalValue = projects
    .filter((p) => p.value && p.stage !== "CANCELLED")
    .reduce((sum, p) => sum + (p.value ?? 0), 0);

  // Group by stage
  const byStage = (stage: ProjectStage) => projects.filter((p) => p.stage === stage);
  const closedProjects = projects.filter((p) => CLOSED_STAGES.includes(p.stage));
  const hasClosedProjects = closedProjects.length > 0;

  return (
    <div className="p-6 space-y-6 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-zinc-100">案件管理</h2>
          <p className="text-sm text-zinc-500 mt-0.5">{projects.length} 個案件</p>
        </div>
        <ProjectCreateForm clients={clients} createAction={createProject} />
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide mb-1">合約總值</p>
          <p className="text-2xl font-bold text-white">
            {totalValue > 0
              ? new Intl.NumberFormat("zh-TW", {
                  style: "currency",
                  currency: "TWD",
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                }).format(totalValue)
              : "—"}
          </p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide mb-1">進行中</p>
          <p className="text-2xl font-bold text-cyan-400">{activeProjects.length}</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide mb-1">已完成</p>
          <p className="text-2xl font-bold text-green-400">{completedProjects.length}</p>
        </div>
      </div>

      {/* Kanban Board — Active Stages */}
      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-zinc-500">
          <svg className="w-12 h-12 mb-4 text-zinc-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-sm">尚無案件，點擊「新增案件」開始</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto pb-2">
            <div className="flex gap-4 min-w-max">
              {ACTIVE_STAGES.map((stage) => {
                const stageProjects = byStage(stage);
                const cfg = STAGE_CONFIG[stage];
                return (
                  <div
                    key={stage}
                    className={`w-64 flex flex-col rounded-xl border ${cfg.color} bg-zinc-900/60`}
                  >
                    {/* Column Header */}
                    <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800/60">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                        <span className="text-sm font-medium text-zinc-300">{cfg.label}</span>
                      </div>
                      <span className="text-xs text-zinc-500 bg-zinc-800 px-2 py-0.5 rounded-full">
                        {stageProjects.length}
                      </span>
                    </div>

                    {/* Cards */}
                    <div className="flex flex-col gap-2.5 p-3 flex-1">
                      {stageProjects.length === 0 ? (
                        <div className="flex items-center justify-center h-20 border border-dashed border-zinc-800 rounded-lg">
                          <span className="text-xs text-zinc-600">無案件</span>
                        </div>
                      ) : (
                        stageProjects.map((project) => {
                          const days = daysSince(project.createdAt);
                          const val = formatValue(project.value, project.currency);
                          return (
                            <Link
                              key={project.id}
                              href={`/projects/${project.id}`}
                              className="group bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-lg p-3 transition-colors cursor-pointer block"
                            >
                              <p className="text-sm font-medium text-zinc-200 group-hover:text-white leading-snug">
                                {project.title}
                              </p>
                              <p className="text-xs text-zinc-500 mt-1 truncate">
                                {project.client.name}
                                {project.client.company ? ` · ${project.client.company}` : ""}
                              </p>
                              <div className="flex items-center justify-between mt-2.5 gap-2">
                                {val ? (
                                  <span className="text-xs text-green-400 font-medium">{val}</span>
                                ) : (
                                  <span />
                                )}
                                <div className="flex items-center gap-1.5">
                                  {project._count.interactions > 0 && (
                                    <span className="text-xs text-zinc-600">
                                      {project._count.interactions} 互動
                                    </span>
                                  )}
                                  <span className="text-xs text-zinc-600">{days}d</span>
                                </div>
                              </div>
                            </Link>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Closed / Archived Section */}
          {hasClosedProjects && (
            <details className="group">
              <summary className="flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-300 cursor-pointer list-none transition-colors select-none">
                <svg
                  className="w-4 h-4 transition-transform group-open:rotate-90"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
                已結案 / 取消 ({closedProjects.length})
              </summary>

              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {closedProjects.map((project) => {
                  const cfg = STAGE_CONFIG[project.stage];
                  const val = formatValue(project.value, project.currency);
                  const days = daysSince(project.createdAt);
                  return (
                    <Link
                      key={project.id}
                      href={`/projects/${project.id}`}
                      className="bg-zinc-900/50 border border-zinc-800 hover:border-zinc-700 rounded-lg p-3 transition-colors cursor-pointer block opacity-70 hover:opacity-100"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${cfg.badge}`}>
                          {cfg.label}
                        </span>
                        <span className="text-xs text-zinc-600">{days}d</span>
                      </div>
                      <p className="text-sm font-medium text-zinc-300 leading-snug">{project.title}</p>
                      <p className="text-xs text-zinc-500 mt-0.5 truncate">{project.client.name}</p>
                      {val && <p className="text-xs text-zinc-500 mt-1.5">{val}</p>}
                    </Link>
                  );
                })}
              </div>
            </details>
          )}
        </>
      )}
    </div>
  );
}
