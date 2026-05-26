import { db } from "@/lib/prisma";
import { nim, NEMOTRON_NANO, NEMOTRON_SUPER } from "@/server/ai/client";
import { retrieveMemories } from "@/server/ai/memory/store";

export interface LineTextEvent {
  type: "message";
  message: { type: "text"; text: string; id: string };
  source: { type: "user"; userId: string };
  replyToken: string;
  timestamp: number;
}

// Process a LINE text message from a user
export async function processLineMessage(
  ownerUserId: string,   // NemoClaw user who owns the LINE OA
  event: LineTextEvent
): Promise<void> {
  const lineUserId = event.source.userId;
  const messageText = event.message.text;

  // Find or create client by LINE user ID
  let client = await db.client.findFirst({
    where: { userId: ownerUserId, lineUserId },
  });

  if (!client) {
    // Try to get display name from LINE API
    let displayName = `LINE用戶_${lineUserId.slice(-6)}`;
    try {
      const profileRes = await fetch(
        `https://api.line.me/v2/bot/profile/${lineUserId}`,
        { headers: { Authorization: `Bearer ${process.env.LINE_CHANNEL_ACCESS_TOKEN}` } }
      );
      if (profileRes.ok) {
        const profile = await profileRes.json() as { displayName: string; pictureUrl?: string };
        displayName = profile.displayName;
      }
    } catch {}

    client = await db.client.create({
      data: {
        userId: ownerUserId,
        name: displayName,
        lineUserId,
        status: "PROSPECT",
        sourceType: "LINE",
      },
    });
  }

  // Record the interaction
  await db.interaction.create({
    data: {
      clientId: client.id,
      type: "LINE",
      content: messageText,
      direction: "INBOUND",
      channel: "line",
      externalId: event.message.id,
      occurredAt: new Date(event.timestamp),
    },
  });

  // Update lastContactAt
  await db.client.update({
    where: { id: client.id },
    data: { lastContactAt: new Date() },
  });

  // Retrieve memories for context
  const memories = await retrieveMemories({
    query: messageText,
    userId: ownerUserId,
    clientId: client.id,
    limit: 3,
  });

  const memorySummary = memories.length > 0
    ? memories.map(m => `- [${m.type}] ${m.content}`).join("\n")
    : "（無歷史記憶）";

  // Generate reply with Nemotron Nano (fast for LINE)
  const prompt = `你是 NemoClaw AI 業務助理，協助回覆 LINE 訊息。請用繁體中文回覆（不超過 100 字，適合 LINE 對話風格）：

客戶：${client.name}
訊息：${messageText}

客戶歷史記憶：
${memorySummary}

請直接寫回覆內容，不需要稱謂。`;

  const resp = await nim.chat.completions.create({
    model: NEMOTRON_NANO,
    messages: [{ role: "user", content: prompt }],
    max_tokens: 200,
    temperature: 0.7,
  });

  const replyContent = resp.choices[0].message.content ?? "感謝您的訊息，我們會盡快回覆。";

  // Save draft to Inbox (PENDING for review)
  await db.aIDraft.create({
    data: {
      userId: ownerUserId,
      clientId: client.id,
      type: "CUSTOM",
      subject: `LINE 回覆：${messageText.slice(0, 50)}`,
      content: replyContent,
      status: "PENDING",
      context: {
        channel: "line",
        lineUserId,
        replyToken: event.replyToken,
        originalMessage: messageText,
        memoriesUsed: memories.length,
      },
    },
  });
}
