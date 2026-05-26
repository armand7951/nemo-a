import { nim, NEMOTRON_SUPER, NEMOTRON_NANO } from "../client";
import { retrieveMemories } from "../memory/store";
import type { Client, SOP, Interaction } from "@prisma/client";

export async function generateProposalDraft(params: {
  client: Client;
  projectBrief: string;
  userId: string;
  sops?: SOP[];
}): Promise<string> {
  const memories = await retrieveMemories({
    query: params.projectBrief,
    userId: params.userId,
    clientId: params.client.id,
    limit: 6,
  });

  const systemPrompt = `你是 ${params.client.name} 的專屬 AI PM，擁有完整的客戶互動記憶。
風格：專業、簡潔、以結果為導向。

客戶資料：
- 公司：${params.client.company ?? "未知"}
- Email：${params.client.email ?? "未提供"}
- 備注：${params.client.notes ?? "無"}

相關記憶：
${memories.map((m) => `• ${m.content}`).join("\n") || "無歷史記錄"}

${
  params.sops?.length
    ? `公司 SOP：\n${params.sops.map((s) => `## ${s.title}\n${s.content}`).join("\n\n")}`
    : ""
}`;

  const res = await nim.chat.completions.create({
    model: NEMOTRON_SUPER,
    max_tokens: 1800,
    temperature: 0.6,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: `請根據以下需求起草一份提案草稿：\n\n${params.projectBrief}` },
    ],
  });

  return res.choices[0]?.message?.content ?? "";
}

export async function generateFollowUpEmail(params: {
  client: Client;
  lastInteraction: Interaction;
  userId: string;
  daysSinceContact: number;
}): Promise<string> {
  const memories = await retrieveMemories({
    query: `跟進 ${params.client.name}`,
    userId: params.userId,
    clientId: params.client.id,
    limit: 4,
  });

  const res = await nim.chat.completions.create({
    model: NEMOTRON_NANO,
    max_tokens: 600,
    temperature: 0.7,
    messages: [
      {
        role: "system",
        content: `你是專業的客戶關係 AI，負責撰寫跟進信件。
風格：真誠、不強迫推銷、以客戶利益為主。
相關記憶：\n${memories.map((m) => `• ${m.content}`).join("\n") || "無"}`,
      },
      {
        role: "user",
        content: `客戶：${params.client.name}（${params.client.email}）
距離上次聯繫：${params.daysSinceContact} 天
上次互動摘要：${params.lastInteraction.content.slice(0, 300)}

請撰寫一封簡短的跟進郵件草稿（繁體中文，200 字以內）。`,
      },
    ],
  });

  return res.choices[0]?.message?.content ?? "";
}

export async function classifyEmail(subject: string, body: string): Promise<{
  type: "inquiry" | "followup" | "complaint" | "proposal" | "other";
  priority: "high" | "medium" | "low";
  suggestedClientName?: string;
}> {
  const res = await nim.chat.completions.create({
    model: NEMOTRON_NANO,
    max_tokens: 150,
    temperature: 0.1,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `分析郵件並回傳 JSON：
{"type": "inquiry|followup|complaint|proposal|other", "priority": "high|medium|low", "suggestedClientName": "string or null"}`,
      },
      {
        role: "user",
        content: `主旨：${subject}\n內容：${body.slice(0, 500)}`,
      },
    ],
  });

  try {
    return JSON.parse(res.choices[0]?.message?.content ?? "{}");
  } catch {
    return { type: "other", priority: "medium" };
  }
}
