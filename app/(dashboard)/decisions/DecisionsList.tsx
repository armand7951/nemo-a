"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

interface Escalation {
  esc_id: string;
  token: string;
  client_name: string;
  user_msg: string;
  rule: number;
  rule_name: string;
  pm_brief: string;
  created_at: string;
  status: "pending" | "resolved";
  action?: string;
  armand_note?: string;
  client_reply?: string;
  resolved_at?: string;
  composed_by?: string;
}

const RULE_LABEL: Record<string, { emoji: string; label: string }> = {
  money: { emoji: "💰", label: "報價／金額" },
  timeline: { emoji: "📅", label: "時程承諾" },
  contract: { emoji: "📜", label: "合約條款" },
  complaint: { emoji: "😤", label: "情緒／投訴" },
  refund: { emoji: "🚫", label: "退款／終止" },
  "first-contact": { emoji: "👋", label: "新客戶首次接觸" },
  nda: { emoji: "🔐", label: "NDA／機密" },
  unknown: { emoji: "❓", label: "全新狀況" },
  "stakeholder-change": { emoji: "👥", label: "窗口變動" },
  competitor: { emoji: "🏢", label: "競品／比價" },
  meeting: { emoji: "🤝", label: "面對面會議" },
  portfolio: { emoji: "📂", label: "作品／案例" },
  referral: { emoji: "🎁", label: "轉介紹" },
  "knowledge-gap": { emoji: "📭", label: "vault 缺資料" },
};

const HIGH_RULES = new Set([1, 2, 3, 4, 5, 7, 11, 13]);

export default function DecisionsList() {
  const [items, setItems] = useState<Escalation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "resolved">("pending");

  useEffect(() => {
    let timer: NodeJS.Timeout;
    async function load() {
      try {
        const res = await fetch("/api/decisions", { cache: "no-store" });
        const data = await res.json();
        setItems(data.items ?? []);
      } finally {
        setLoading(false);
      }
    }
    load();
    timer = setInterval(load, 6000); // auto-refresh
    return () => clearInterval(timer);
  }, []);

  const filtered = items.filter((it) => filter === "all" || it.status === filter);
  const pendingCount = items.filter((it) => it.status === "pending").length;
  const resolvedCount = items.filter((it) => it.status === "resolved").length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold">PM 決策中心</h2>
          <p className="text-zinc-500 text-sm mt-0.5">
            客戶在 <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-xs">/chat/[token]</code> 跟 PM 對話 ·
            觸發升級時你在這裡或 Discord 一鍵核可
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="bg-amber-500/10 border border-amber-500/30 text-amber-400 px-3 py-1 rounded-full">
            ⏳ 待處理 {pendingCount}
          </span>
          <span className="bg-green-500/10 border border-green-500/30 text-green-400 px-3 py-1 rounded-full">
            ✅ 已處理 {resolvedCount}
          </span>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 border-b border-zinc-800">
        {[
          { v: "pending" as const, label: "⏳ 待處理", count: pendingCount },
          { v: "resolved" as const, label: "✅ 已處理", count: resolvedCount },
          { v: "all" as const, label: "全部", count: items.length },
        ].map((t) => (
          <button
            key={t.v}
            onClick={() => setFilter(t.v)}
            className={`px-4 py-2 text-sm border-b-2 -mb-px transition-colors ${
              filter === t.v
                ? "border-green-500 text-white"
                : "border-transparent text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {t.label} <span className="text-xs opacity-60">({t.count})</span>
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 border-2 border-zinc-700 border-t-green-500 rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-12 text-center">
          <p className="text-3xl mb-3">{filter === "pending" ? "🎉" : "📭"}</p>
          <p className="text-zinc-400 font-medium">
            {filter === "pending" ? "沒有待處理的決策" : "還沒有任何決策記錄"}
          </p>
          <p className="text-zinc-600 text-sm mt-1">
            {filter === "pending"
              ? "PM 都在自主處理客戶訊息中"
              : "客戶在 /chat/[token] 對話時觸發升級才會出現"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((esc) => {
            const isPending = esc.status === "pending";
            const isHigh = HIGH_RULES.has(esc.rule);
            const rule = RULE_LABEL[esc.rule_name] ?? { emoji: "❓", label: esc.rule_name };
            return (
              <Link
                key={esc.esc_id}
                href={`/decisions/${esc.esc_id}`}
                className={`block bg-zinc-900 border rounded-xl p-4 hover:border-zinc-600 transition-colors ${
                  isPending
                    ? isHigh
                      ? "border-red-500/40"
                      : "border-amber-500/40"
                    : "border-zinc-800 opacity-80"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-zinc-200">{esc.client_name}</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          isHigh
                            ? "bg-red-500/10 text-red-400"
                            : "bg-amber-500/10 text-amber-400"
                        }`}
                      >
                        {rule.emoji} #{esc.rule} {rule.label}
                      </span>
                      {isPending ? (
                        <span className="text-xs bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                          待決策
                        </span>
                      ) : (
                        <span className="text-xs bg-green-500/10 text-green-400 px-2 py-0.5 rounded-full">
                          ✅ 已處理
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-zinc-400 mt-2 line-clamp-2">
                      💬 {esc.user_msg}
                    </p>
                    {!isPending && esc.client_reply && (
                      <p className="text-xs text-green-400 mt-1.5 line-clamp-2">
                        → {esc.client_reply}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-zinc-500">
                      {new Date(esc.created_at).toLocaleString("zh-TW", {
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    {isPending && (
                      <p className="text-xs text-blue-400 mt-1">→ 點開決策</p>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <p className="text-xs text-zinc-600 text-center pt-4">
        🔄 自動每 6 秒更新 · 完整 audit log 在 Obsidian /
        <code className="bg-zinc-800 px-1 rounded">PM決策日誌.md</code>
      </p>
    </div>
  );
}
