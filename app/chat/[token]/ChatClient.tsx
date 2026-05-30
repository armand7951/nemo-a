"use client";
import { useEffect, useRef, useState } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
  ts: number;
  escalated?: boolean;
  rule?: string;
  fromArmand?: boolean; // Armand's decision delivered via long-poll
}

interface QueuedMessage {
  content: string;
  kind: string;
  esc_id?: string;
  ts: number;
}

interface ChatResponse {
  reply: string;
  escalated: boolean;
  rule_triggered?: number;
  rule_name?: string;
  actions: string[];
  error?: string;
}

export default function ChatClient({ token }: { token: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load history: server first (cross-device), fall back to localStorage
  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      try {
        const res = await fetch(`/api/history/${encodeURIComponent(token)}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as { messages: Message[] };
          if (!cancelled && data.messages && data.messages.length > 0) {
            setMessages(data.messages);
            return;
          }
        }
      } catch {
        // fall through to localStorage
      }

      if (cancelled) return;

      const saved = localStorage.getItem(`nemoclaw-chat-${token}`);
      if (saved) {
        try {
          setMessages(JSON.parse(saved));
        } catch {}
      } else {
        // Initial greeting from PM
        setMessages([
          {
            role: "assistant",
            content:
              "您好！我是 Armand 的 AI 助理。請問我可以怎麼稱呼您？以及今天想了解什麼呢？",
            ts: Date.now(),
          },
        ]);
      }
    }

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, [token]);

  // Save to localStorage
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(`nemoclaw-chat-${token}`, JSON.stringify(messages));
    }
  }, [messages, token]);

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // ── Long-poll for PM messages pushed by Armand's decisions ──────────────
  useEffect(() => {
    let cancelled = false;

    async function pollOnce() {
      if (cancelled) return;
      try {
        const res = await fetch(`/api/poll/${encodeURIComponent(token)}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as { messages: QueuedMessage[] };
          if (data.messages && data.messages.length > 0) {
            setMessages((prev) => [
              ...prev,
              ...data.messages.map((m) => ({
                role: "assistant" as const,
                content: m.content,
                ts: m.ts,
                fromArmand: m.kind === "armand_decision",
              })),
            ]);
          }
        }
      } catch {
        // silent — keep polling
      }
    }

    // Initial poll
    pollOnce();
    // Repeat every 4s while tab is visible
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") pollOnce();
    }, 4000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [token]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: Message = { role: "user", content: text, ts: Date.now() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/pm-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          message: text,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = (await res.json()) as ChatResponse;
      const reply: Message = {
        role: "assistant",
        content: data.error
          ? "抱歉，我這裡出了點狀況，請稍後再試一次。"
          : data.reply,
        ts: Date.now(),
        escalated: data.escalated,
        rule: data.rule_name,
      };
      setMessages((prev) => [...prev, reply]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "連線失敗，請稍後再試。",
          ts: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    if (confirm("確定要清除對話紀錄嗎？")) {
      localStorage.removeItem(`nemoclaw-chat-${token}`);
      setMessages([
        {
          role: "assistant",
          content:
            "您好！我是 Armand 的 AI 助理。請問我可以怎麼稱呼您？以及今天想了解什麼呢？",
          ts: Date.now(),
        },
      ]);
    }
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-zinc-50 to-zinc-100 dark:from-zinc-950 dark:to-zinc-900">
      {/* Header */}
      <header className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-4 py-3 shadow-sm">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center text-white font-bold text-sm">
              N
            </div>
            <div>
              <h1 className="font-semibold text-zinc-900 dark:text-white text-sm">
                Nemo<span className="text-green-500">Claw</span> AI PM
              </h1>
              <p className="text-xs text-zinc-500">Armand 的 AI 助理 · 24/7 在線</p>
            </div>
          </div>
          <button
            onClick={reset}
            className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
          >
            清除對話
          </button>
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto space-y-4">
          {messages.map((msg, i) => (
            <MessageBubble key={i} msg={msg} />
          ))}
          {loading && <TypingIndicator />}
        </div>
      </div>

      {/* Input */}
      <div className="bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 px-4 py-3">
        <div className="max-w-2xl mx-auto flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="輸入訊息... (Enter 送出，Shift+Enter 換行)"
            className="flex-1 resize-none rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-4 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/20"
            rows={1}
            disabled={loading}
          />
          <button
            onClick={send}
            disabled={loading || !input.trim()}
            className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 disabled:bg-zinc-300 dark:disabled:bg-zinc-700 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors"
          >
            送出
          </button>
        </div>
        <p className="max-w-2xl mx-auto mt-2 text-xs text-zinc-400 text-center">
          🔒 對話內容由 NemoClaw AI 安全處理 · 重要決策會由 Armand 親自確認
        </p>
      </div>
    </div>
  );
}

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
          isUser
            ? "bg-green-600 text-white rounded-br-md"
            : msg.fromArmand
            ? "bg-blue-50 dark:bg-blue-900/20 border border-blue-300 dark:border-blue-700 text-zinc-900 dark:text-zinc-100 rounded-bl-md shadow-sm"
            : "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-bl-md shadow-sm"
        }`}
      >
        {msg.fromArmand && (
          <p className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold mb-1">
            ✨ Armand 確認後回覆
          </p>
        )}
        <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
        {msg.escalated && (
          <div className="mt-1.5 pt-1.5 border-t border-zinc-200 dark:border-zinc-700 flex items-center gap-1.5">
            <span className="text-[10px] text-amber-600 dark:text-amber-400">
              🛡️ 已通知 Armand 進行決策
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
        <div className="flex gap-1">
          {[0, 200, 400].map((delay) => (
            <span
              key={delay}
              className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
