"use client";
import { useEffect, useState } from "react";

interface Escalation {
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

const RULE_LABELS: Record<string, string> = {
  money: "💰 報價／金額",
  timeline: "📅 時程承諾",
  contract: "📜 合約條款",
  complaint: "😤 客戶情緒／投訴",
  refund: "🚫 退款／終止",
  "first-contact": "👋 新客戶初次接觸",
  nda: "🔐 NDA／機密",
  unknown: "❓ 全新狀況",
  "stakeholder-change": "👥 對接窗口變動",
  competitor: "🏢 競品／比價",
  meeting: "🤝 面對面會議",
  portfolio: "📂 作品／案例",
  referral: "🎁 轉介紹",
  "knowledge-gap": "📭 vault 缺資料",
};

const HIGH_RULES = new Set([1, 2, 3, 4, 5, 7, 11, 13]);

export default function DecisionClient({ escId }: { escId: string }) {
  const [esc, setEsc] = useState<Escalation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<"approve" | "custom">("approve");
  const [armandNote, setArmandNote] = useState("");
  const [clientReply, setClientReply] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/decisions/${escId}`, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) {
          const err = await r.json().catch(() => ({}));
          throw new Error(err.error ?? `error ${r.status}`);
        }
        return r.json();
      })
      .then((d: Escalation) => setEsc(d))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [escId]);

  async function submit(action: "approve" | "reject" | "custom") {
    if (!esc) return;
    setSubmitting(true);
    setResult(null);
    try {
      const res = await fetch(`/api/decisions/${escId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          armand_note: action === "custom" ? armandNote : "",
          client_reply: tab === "custom" && clientReply.trim() ? clientReply : "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "送出失敗");
      setResult(data.client_reply ?? "✅ 已送出");
      // refresh detail
      const r = await fetch(`/api/decisions/${escId}`, { cache: "no-store" });
      if (r.ok) setEsc(await r.json());
    } catch (e: any) {
      setResult(`❌ ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-zinc-300 border-t-green-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !esc) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-6">
        <div className="bg-white dark:bg-zinc-900 border border-red-200 dark:border-red-900 rounded-2xl p-6 max-w-sm">
          <p className="text-red-600 dark:text-red-400 font-medium">無法載入</p>
          <p className="text-sm text-zinc-500 mt-2">{error}</p>
          <p className="text-xs text-zinc-400 mt-3">esc_id: {escId}</p>
        </div>
      </div>
    );
  }

  const isHigh = HIGH_RULES.has(esc.rule);
  const isResolved = esc.status !== "pending";
  const ruleLabel = RULE_LABELS[esc.rule_name] ?? esc.rule_name;

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-zinc-100 dark:from-zinc-950 dark:to-zinc-900">
      {/* Header */}
      <header className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-4 py-3 sticky top-0 z-10 shadow-sm">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div>
            <h1 className="font-semibold text-sm">PM 決策中心</h1>
            <p className="text-xs text-zinc-500">esc: {escId}</p>
          </div>
          <a href="/" className="text-xs text-zinc-400 hover:text-zinc-600">← Dashboard</a>
        </div>
      </header>

      <main className="max-w-lg mx-auto p-4 space-y-4">
        {/* Status badge */}
        {isResolved ? (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-3 text-sm text-green-700 dark:text-green-400">
            ✅ 已處理 · {esc.resolved_at?.slice(0, 19).replace("T", " ")}
          </div>
        ) : (
          <div
            className={`${
              isHigh
                ? "bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-800 text-red-700 dark:text-red-400"
                : "bg-amber-50 dark:bg-amber-900/20 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-400"
            } border rounded-xl p-3 text-sm font-medium flex items-center gap-2`}
          >
            <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
            等待決策 · {isHigh ? "HIGH" : "MEDIUM"}
          </div>
        )}

        {/* Client info */}
        <section className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-500">客戶</p>
              <p className="font-semibold text-lg">{esc.client_name}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-zinc-500">規則 #{esc.rule}</p>
              <p className="text-sm font-medium">{ruleLabel}</p>
            </div>
          </div>
          <p className="text-xs text-zinc-400 mt-1">{esc.created_at.slice(0, 19).replace("T", " ")}</p>
        </section>

        {/* Client's message */}
        <section className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <p className="text-xs text-zinc-500 mb-2">💬 客戶說：</p>
          <p className="text-sm whitespace-pre-wrap leading-relaxed">{esc.user_msg}</p>
        </section>

        {/* PM's recommendation */}
        <section className="bg-blue-50 dark:bg-blue-900/10 rounded-2xl p-4 border border-blue-200 dark:border-blue-900 shadow-sm">
          <p className="text-xs text-blue-700 dark:text-blue-400 font-medium mb-2">💡 PM 建議：</p>
          <p className="text-sm whitespace-pre-wrap leading-relaxed">{esc.pm_brief}</p>
        </section>

        {/* Already-resolved view */}
        {isResolved && esc.client_reply && (
          <section className="bg-green-50 dark:bg-green-900/10 rounded-2xl p-4 border border-green-200 dark:border-green-900 shadow-sm">
            <p className="text-xs text-green-700 dark:text-green-400 font-medium mb-2">📤 已回覆客戶：</p>
            <p className="text-sm whitespace-pre-wrap leading-relaxed">{esc.client_reply}</p>
            {esc.armand_note && (
              <>
                <p className="text-xs text-zinc-500 mt-3 mb-1">你的指示：</p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">{esc.armand_note}</p>
              </>
            )}
          </section>
        )}

        {/* Decision form */}
        {!isResolved && (
          <section className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-3">
            <p className="text-sm font-semibold">你的決策</p>

            {/* Quick approve / reject */}
            <div className="flex gap-2">
              <button
                disabled={submitting}
                onClick={() => submit("approve")}
                className="flex-1 px-4 py-3 rounded-xl bg-green-600 hover:bg-green-500 disabled:bg-zinc-300 text-white text-sm font-semibold transition-colors"
              >
                ✅ 同意 PM 建議
              </button>
              <button
                disabled={submitting}
                onClick={() => submit("reject")}
                className="flex-1 px-4 py-3 rounded-xl bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600 disabled:opacity-50 text-zinc-900 dark:text-zinc-100 text-sm font-semibold transition-colors"
              >
                ❌ 反對
              </button>
            </div>

            {/* Custom */}
            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3 space-y-2">
              <div className="flex gap-2 text-xs">
                <button
                  onClick={() => setTab("approve")}
                  className={`px-2 py-1 rounded-md ${
                    tab === "approve"
                      ? "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300"
                      : "text-zinc-500"
                  }`}
                >
                  🤖 給指示，AI 幫我寫
                </button>
                <button
                  onClick={() => setTab("custom")}
                  className={`px-2 py-1 rounded-md ${
                    tab === "custom"
                      ? "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300"
                      : "text-zinc-500"
                  }`}
                >
                  ✏️ 我自己寫回覆
                </button>
              </div>
              {tab === "approve" ? (
                <>
                  <textarea
                    value={armandNote}
                    onChange={(e) => setArmandNote(e.target.value)}
                    placeholder="例：報價 80 萬，分兩期付款，11 月底前可交付"
                    rows={3}
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-sm focus:outline-none focus:border-green-500"
                  />
                  <button
                    disabled={submitting || !armandNote.trim()}
                    onClick={() => submit("custom")}
                    className="w-full px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-300 text-white text-sm font-semibold"
                  >
                    🤖 AI 幫我寫回覆
                  </button>
                </>
              ) : (
                <>
                  <textarea
                    value={clientReply}
                    onChange={(e) => setClientReply(e.target.value)}
                    placeholder="直接寫你要 PM 回覆給客戶的話..."
                    rows={4}
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-sm focus:outline-none focus:border-green-500"
                  />
                  <button
                    disabled={submitting || !clientReply.trim()}
                    onClick={() => submit("custom")}
                    className="w-full px-4 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-300 text-white text-sm font-semibold"
                  >
                    ✏️ 用我寫的內容回覆
                  </button>
                </>
              )}
            </div>

            {submitting && (
              <p className="text-xs text-zinc-500 text-center pt-1">送出中...</p>
            )}

            {result && (
              <div className="mt-2 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-xs text-green-700 dark:text-green-400">
                {result}
              </div>
            )}
          </section>
        )}

        <p className="text-xs text-zinc-400 text-center py-4">
          🔒 NemoClaw PM · 客戶將自動收到你的決策
        </p>
      </main>
    </div>
  );
}
