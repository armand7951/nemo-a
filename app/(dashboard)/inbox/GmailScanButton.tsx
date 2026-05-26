"use client";
import { useState } from "react";

interface ScanResult {
  scanned?: number;
  drafted?: number;
  skipped?: number;
  message?: string;
  error?: string;
}

export default function GmailScanButton() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);

  async function handleScan() {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/gmail/scan", { method: "POST" });
      const data = await res.json() as ScanResult;
      setResult(data);
      if (data.drafted && data.drafted > 0) {
        // Reload to show new drafts
        setTimeout(() => window.location.reload(), 1500);
      }
    } catch {
      setResult({ error: "掃描失敗，請稍後再試" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        onClick={handleScan}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
      >
        {loading ? (
          <>
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            AI 讀信中...
          </>
        ) : (
          <>📧 掃描 Gmail</>
        )}
      </button>
      {result && (
        <p className={`text-xs ${result.error ? "text-red-400" : "text-green-400"}`}>
          {result.error ?? result.message}
        </p>
      )}
    </div>
  );
}
