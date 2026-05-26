"use client";
import { useState, useRef } from "react";

interface CardData {
  name?: string;
  company?: string;
  position?: string;
  email?: string;
  phone?: string;
  address?: string;
  website?: string;
  notes?: string;
}

interface UploadResult {
  success?: boolean;
  error?: string;
  client?: { id: string; name: string; email?: string | null };
  cardData?: CardData;
  draftId?: string;
  isNew?: boolean;
}

export default function BusinessCardUpload({ onSuccess }: { onSuccess?: () => void }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Show preview immediately
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target?.result as string);
    reader.readAsDataURL(file);

    setLoading(true);
    setResult(null);

    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch("/api/clients/business-card", {
        method: "POST",
        body: formData,
      });
      const data: UploadResult = await res.json();
      setResult(data);
      if (data.success) {
        onSuccess?.();
        // Reset the file input so the same file can be re-selected if needed
        if (fileRef.current) fileRef.current.value = "";
      }
    } catch {
      setResult({ error: "上傳失敗，請重試" });
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setResult(null);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="space-y-3">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFile}
      />

      <button
        onClick={() => {
          reset();
          fileRef.current?.click();
        }}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
      >
        {loading ? (
          <>
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            AI 解析中...
          </>
        ) : (
          <>📇 掃描名片</>
        )}
      </button>

      {preview && !result && (
        <img
          src={preview}
          className="w-48 h-28 object-cover rounded-lg border border-zinc-700"
          alt="名片預覽"
        />
      )}

      {result?.success && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 text-sm">
          <p className="text-green-400 font-medium">
            {result.isNew ? "✅ 已建立客戶：" : "✅ 已更新客戶："}
            {result.client?.name}
          </p>
          {result.cardData && (
            <div className="mt-1 text-zinc-400 text-xs space-y-0.5">
              {result.cardData.company && <p>🏢 {result.cardData.company}</p>}
              {result.cardData.position && <p>💼 {result.cardData.position}</p>}
              {result.cardData.email && <p>📧 {result.cardData.email}</p>}
              {result.cardData.phone && <p>📱 {result.cardData.phone}</p>}
            </div>
          )}
          {result.draftId && (
            <p className="mt-2 text-xs text-zinc-500">
              📩 已生成歡迎信草稿，前往{" "}
              <a href="/inbox" className="text-blue-400 hover:underline">
                Inbox
              </a>{" "}
              審核
            </p>
          )}
        </div>
      )}

      {result?.error && (
        <p className="text-red-400 text-xs">{result.error}</p>
      )}
    </div>
  );
}
