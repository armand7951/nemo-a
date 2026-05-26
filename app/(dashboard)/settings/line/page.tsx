import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export default async function LineSettingsPage() {
  const session = await auth();
  if (!session) return null;

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { lineConfig: true },
  });

  const lineConfig = user?.lineConfig as Record<string, string> | null;

  async function saveLineConfig(formData: FormData) {
    "use server";
    const sess = await (await import("@/lib/auth")).auth();
    if (!sess?.user?.id) return;

    await db.user.update({
      where: { id: sess.user.id },
      data: {
        lineConfig: {
          lineOAUserId: formData.get("lineOAUserId") as string,
          webhookUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? "https://your-domain.vercel.app"}/api/line/webhook`,
        },
      },
    });
    revalidatePath("/settings/line");
  }

  const webhookUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? "https://your-domain.vercel.app"}/api/line/webhook`;

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-semibold">LINE 官方帳號設定</h2>
        <p className="text-zinc-500 text-sm mt-0.5">連接您的 LINE Official Account，AI 自動處理客戶訊息</p>
      </div>

      {/* Setup Guide */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-3">
        <h3 className="font-medium text-sm">📋 設定步驟</h3>
        <ol className="text-sm text-zinc-400 space-y-2 list-decimal list-inside">
          <li>前往 <a href="https://developers.line.biz" target="_blank" className="text-blue-400 hover:underline">LINE Developers Console</a> 建立 Messaging API Channel</li>
          <li>在 Basic Settings 取得 Channel Secret，加入 .env.local：<code className="bg-zinc-800 px-1 rounded text-xs">LINE_CHANNEL_SECRET=xxx</code></li>
          <li>在 Messaging API 取得 Channel Access Token，加入：<code className="bg-zinc-800 px-1 rounded text-xs">LINE_CHANNEL_ACCESS_TOKEN=xxx</code></li>
          <li>在 Webhook Settings 設定 Webhook URL 為下方網址</li>
          <li>開啟 &quot;Use webhook&quot; 開關</li>
        </ol>
      </div>

      {/* Webhook URL */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-2">
        <h3 className="font-medium text-sm">🔗 Webhook URL</h3>
        <div className="flex items-center gap-2">
          <code className="flex-1 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-green-400 font-mono">
            {webhookUrl}
          </code>
        </div>
        <p className="text-xs text-zinc-600">將此 URL 貼到 LINE Developers Console 的 Webhook URL 欄位</p>
      </div>

      {/* Save LINE OA User ID */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-3">
        <h3 className="font-medium text-sm">⚙️ 帳號設定</h3>
        <form action={saveLineConfig} className="space-y-3">
          <div>
            <label className="text-xs text-zinc-400 block mb-1">LINE OA User ID（Uxxxxxxxx...）</label>
            <input
              name="lineOAUserId"
              defaultValue={lineConfig?.lineOAUserId ?? ""}
              placeholder="U1234567890abcdef..."
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
            />
            <p className="text-xs text-zinc-600 mt-1">在 LINE Developers Console → Basic Settings → Your user ID</p>
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            💾 儲存設定
          </button>
        </form>
        {lineConfig?.lineOAUserId && (
          <p className="text-xs text-green-400">✅ 已設定 LINE OA: {lineConfig.lineOAUserId}</p>
        )}
      </div>

      {/* Env vars reminder */}
      <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 text-xs text-amber-400/80 space-y-1">
        <p className="font-medium">⚠️ 記得加入環境變數</p>
        <pre className="text-zinc-400 mt-1">LINE_CHANNEL_SECRET=your_channel_secret
LINE_CHANNEL_ACCESS_TOKEN=your_access_token</pre>
      </div>
    </div>
  );
}
