import { nim, NEMOTRON_NANO } from "@/server/ai/client";
import { db } from "@/lib/prisma";

// Score a piece of text: returns -100 (very negative) to +100 (very positive)
export async function analyzeSentiment(text: string): Promise<number> {
  const prompt = `Analyze the sentiment of this message and return ONLY a JSON number between -100 and 100.
-100 = very angry/negative, 0 = neutral, +100 = very happy/positive.

Message: "${text.slice(0, 500)}"

Return only: {"score": <number>}`;

  try {
    const resp = await nim.chat.completions.create({
      model: NEMOTRON_NANO,
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_tokens: 20,
      temperature: 0.1,
    });
    const data = JSON.parse(resp.choices[0].message.content ?? "{}") as { score: number };
    return Math.max(-100, Math.min(100, data.score ?? 0));
  } catch {
    return 0;
  }
}

// Scan recent unscored interactions and add sentiment scores
export async function scoreRecentInteractions(userId: string): Promise<void> {
  const interactions = await db.interaction.findMany({
    where: {
      client: { userId },
      sentimentScore: null,
      direction: "INBOUND",
      type: { in: ["EMAIL", "LINE"] },
    },
    orderBy: { occurredAt: "desc" },
    take: 20,
  });

  for (const interaction of interactions) {
    const score = await analyzeSentiment(interaction.content);
    await db.interaction.update({
      where: { id: interaction.id },
      data: { sentimentScore: score },
    });
  }
}

// Get average sentiment for a client (last 30 days)
export async function getClientSentiment(clientId: string): Promise<{
  avg: number;
  trend: "improving" | "declining" | "stable";
  alertLevel: "ok" | "warning" | "critical";
}> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const interactions = await db.interaction.findMany({
    where: {
      clientId,
      sentimentScore: { not: null },
      occurredAt: { gte: thirtyDaysAgo },
    },
    orderBy: { occurredAt: "asc" },
    select: { sentimentScore: true, occurredAt: true },
  });

  if (interactions.length === 0) return { avg: 0, trend: "stable", alertLevel: "ok" };

  const scores = interactions.map(i => i.sentimentScore as number);
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;

  // Trend: compare first half vs second half
  const mid = Math.floor(scores.length / 2);
  const firstHalfAvg = scores.slice(0, mid).reduce((a, b) => a + b, 0) / (mid || 1);
  const secondHalfAvg = scores.slice(mid).reduce((a, b) => a + b, 0) / (scores.length - mid || 1);
  const trend = secondHalfAvg > firstHalfAvg + 10 ? "improving"
    : secondHalfAvg < firstHalfAvg - 10 ? "declining"
    : "stable";

  const alertLevel = avg < -30 ? "critical" : avg < -10 ? "warning" : "ok";

  return { avg: Math.round(avg), trend, alertLevel };
}
