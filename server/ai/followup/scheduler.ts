import { db } from "@/lib/prisma";
import { nim, NEMOTRON_NANO } from "@/server/ai/client";

// Check clients who haven't been contacted in X days
// Create follow-up draft suggestions
export async function generateFollowUpDrafts(userId: string): Promise<number> {
  // Find clients not contacted in 7+ days (ACTIVE) or 3+ days (VIP)
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

  const clients = await db.client.findMany({
    where: {
      userId,
      status: { in: ["ACTIVE", "VIP"] },
      OR: [
        { status: "VIP", lastContactAt: { lt: threeDaysAgo } },
        { status: "ACTIVE", lastContactAt: { lt: sevenDaysAgo } },
        { status: "ACTIVE", lastContactAt: null, createdAt: { lt: sevenDaysAgo } },
      ],
    },
    include: {
      memories: { orderBy: { createdAt: "desc" }, take: 3 },
      interactions: { orderBy: { occurredAt: "desc" }, take: 1 },
    },
    take: 5,
  });

  let created = 0;
  for (const client of clients) {
    // Skip if there's already a pending follow-up draft for this client
    const existing = await db.aIDraft.findFirst({
      where: { userId, clientId: client.id, status: "PENDING", type: "EMAIL_FOLLOWUP" },
    });
    if (existing) continue;

    // Generate follow-up email with Nemotron Nano
    const lastInteraction = client.interactions[0];
    const memoryContext = client.memories.map(m => `- ${m.content}`).join("\n") || "（無歷史記憶）";
    const daysSince = lastInteraction
      ? Math.floor((now.getTime() - new Date(lastInteraction.occurredAt).getTime()) / 86400000)
      : "多";

    const prompt = `你是 NemoClaw AI 業務助理 Rita。請為以下客戶撰寫一封簡短的繁體中文跟進信（不超過 150 字）：

客戶：${client.name}（${client.company ?? ""}）
上次聯絡：${daysSince} 天前
歷史記憶：
${memoryContext}

請直接寫信件內容，包含稱謂和結尾簽名「NemoClaw 團隊」。`;

    const resp = await nim.chat.completions.create({
      model: NEMOTRON_NANO,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 300,
      temperature: 0.7,
    });

    const content = resp.choices[0].message.content ?? "";
    if (!content) continue;

    await db.aIDraft.create({
      data: {
        userId,
        clientId: client.id,
        type: "EMAIL_FOLLOWUP",
        subject: `跟進：${client.name}`,
        content,
        status: "PENDING",
        context: {
          scheduledFollowUp: true,
          daysSinceLastContact: daysSince,
          memoriesUsed: client.memories.length,
          generatedBy: "Rita-FollowupScheduler",
        },
      },
    });
    created++;
  }
  return created;
}
