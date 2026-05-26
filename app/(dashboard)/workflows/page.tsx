import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";

const WORKFLOW_TEMPLATES = [
  {
    name: "Gmail 收信 → AI 分類 → 草稿回覆",
    trigger: "新郵件",
    steps: 3,
    icon: "📧",
    status: "即將推出",
  },
  {
    name: "新客戶 → 歡迎信 → 記憶建立",
    trigger: "新客戶建立",
    steps: 3,
    icon: "👋",
    status: "即將推出",
  },
  {
    name: "30天未聯繫 → 跟進提醒",
    trigger: "排程每日",
    steps: 2,
    icon: "⏰",
    status: "即將推出",
  },
  {
    name: "提案核准 → Gmail 發送 → 記憶更新",
    trigger: "草稿核准",
    steps: 3,
    icon: "✅",
    status: "即將推出",
  },
];

export default async function WorkflowsPage() {
  const session = await auth();
  if (!session) return null;

  const [workflows, runs] = await Promise.all([
    db.workflow.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { user: true } } },
    }),
    db.workflowRun.findMany({
      where: {
        workflow: { userId: session.user.id },
      },
      take: 10,
      orderBy: { startedAt: "desc" },
      include: { workflow: { select: { name: true } } },
    }),
  ]);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Workflow 自動化</h2>
        <p className="text-zinc-500 text-sm mt-0.5">AI 員工的自動化工作流程</p>
      </div>

      {/* Coming soon banner */}
      <div className="bg-green-500/5 border border-green-500/20 rounded-xl p-4 flex items-center gap-3">
        <span className="text-2xl">🚧</span>
        <div>
          <p className="text-sm font-medium text-green-400">Workflow 引擎開發中</p>
          <p className="text-xs text-zinc-500 mt-0.5">以下範本將在下個版本正式上線，目前已可手動從客戶頁面觸發 AI 操作</p>
        </div>
      </div>

      {/* Templates */}
      <div>
        <p className="text-sm font-medium text-zinc-400 mb-3">預設 Workflow 範本</p>
        <div className="space-y-2">
          {WORKFLOW_TEMPLATES.map((t, i) => (
            <div key={i} className="flex items-center justify-between bg-zinc-900 border border-zinc-800/50 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <span className="text-xl">{t.icon}</span>
                <div>
                  <p className="text-sm font-medium">{t.name}</p>
                  <p className="text-xs text-zinc-500">觸發：{t.trigger} · {t.steps} 個步驟</p>
                </div>
              </div>
              <span className="text-xs text-zinc-600 bg-zinc-800 px-2 py-1 rounded-full">
                {t.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Active workflows */}
      {workflows.length > 0 && (
        <div>
          <p className="text-sm font-medium text-zinc-400 mb-3">已啟用 Workflows</p>
          <div className="space-y-2">
            {workflows.map((w) => (
              <div key={w.id} className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <p className="text-sm">{w.name}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full ${w.isActive ? "bg-green-500/10 text-green-400" : "bg-zinc-500/10 text-zinc-500"}`}>
                  {w.isActive ? "執行中" : "已暫停"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent runs */}
      {runs.length > 0 && (
        <div>
          <p className="text-sm font-medium text-zinc-400 mb-3">最近執行記錄</p>
          <div className="space-y-2">
            {runs.map((r) => (
              <div key={r.id} className="flex items-center justify-between bg-zinc-900/50 border border-zinc-800/50 rounded-lg px-4 py-3">
                <span className="text-sm text-zinc-400">{r.workflow.name}</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-zinc-600">{new Date(r.startedAt).toLocaleString("zh-TW")}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    r.status === "COMPLETED" ? "bg-green-500/10 text-green-400" :
                    r.status === "FAILED" ? "bg-red-500/10 text-red-400" :
                    r.status === "RUNNING" ? "bg-blue-500/10 text-blue-400" :
                    "bg-amber-500/10 text-amber-400"
                  }`}>{r.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
