"use client";
import { useState } from "react";

interface ReportData {
  weekOf: string;
  stats: {
    totalClients: number;
    newClients: number;
    interactions: number;
    sentEmails: number;
    pendingDrafts: number;
    activeProjects: number;
  };
  newClientsList: { name: string; company?: string; sourceType?: string }[];
  activeProjectsList: { title: string; stage: string; client: string }[];
  summary: string;
}

export default function ReportsPage() {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ReportData | null>(null);

  async function generateReport() {
    setLoading(true);
    try {
      const res = await fetch("/api/reports/weekly");
      const data = await res.json() as ReportData;
      setReport(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const STAGE_LABELS: Record<string, string> = {
    INQUIRY: "詢問中", PROPOSAL: "提案", NEGOTIATION: "談判",
    CONTRACTED: "簽約", EXECUTING: "執行中", COMPLETED: "完成", CANCELLED: "取消",
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold">週報 & 分析</h2>
          <p className="text-zinc-500 text-sm mt-0.5">Nemotron AI 生成的業務週報</p>
        </div>
        <button
          onClick={generateReport}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
        >
          {loading ? (
            <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />生成中...</>
          ) : "📊 生成本週週報"}
        </button>
      </div>

      {!report && !loading && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-12 text-center text-zinc-500">
          <p className="text-3xl mb-3">📊</p>
          <p>點擊「生成本週週報」讓 Nemotron AI 分析您的業務狀況</p>
        </div>
      )}

      {report && (
        <div className="space-y-4">
          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "總客戶數", value: report.stats.totalClients, icon: "👥" },
              { label: "本週新客戶", value: report.stats.newClients, icon: "🆕" },
              { label: "本週互動", value: report.stats.interactions, icon: "💬" },
              { label: "AI 寄出", value: report.stats.sentEmails, icon: "✉️" },
              { label: "待審核", value: report.stats.pendingDrafts, icon: "⏳" },
              { label: "進行中案件", value: report.stats.activeProjects, icon: "📋" },
            ].map(({ label, value, icon }) => (
              <div key={label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center">
                <p className="text-2xl mb-1">{icon}</p>
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {/* AI Summary */}
          <div className="bg-zinc-900 border border-indigo-500/30 rounded-xl p-5 space-y-2">
            <h3 className="font-medium flex items-center gap-2">
              <span className="text-indigo-400">🤖</span> Nemotron 週報分析
              <span className="text-xs text-zinc-600 ml-auto">本週 {report.weekOf} 起</span>
            </h3>
            <div className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">
              {report.summary}
            </div>
          </div>

          {/* New Clients */}
          {report.newClientsList.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-3">
              <h3 className="font-medium text-sm">🆕 本週新客戶</h3>
              <div className="space-y-2">
                {report.newClientsList.map((c, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <span className="text-zinc-200">{c.name}</span>
                    {c.company && <span className="text-zinc-500">{c.company}</span>}
                    {c.sourceType && (
                      <span className="text-xs bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">
                        {c.sourceType === "BUSINESS_CARD" ? "📇 名片" : c.sourceType === "LINE" ? "💬 LINE" : c.sourceType}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Projects */}
          {report.activeProjectsList.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-3">
              <h3 className="font-medium text-sm">📋 進行中案件</h3>
              <div className="space-y-2">
                {report.activeProjectsList.map((p, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="text-zinc-200">{p.title}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-500">{p.client}</span>
                      <span className="text-xs bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">
                        {STAGE_LABELS[p.stage] ?? p.stage}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
