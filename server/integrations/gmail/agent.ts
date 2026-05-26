/**
 * Gmail AI Agent:
 * 1. Classifies an email (type, priority, sentiment)
 * 2. Finds matching client by sender email
 * 3. Retrieves relevant memories
 * 4. Generates a context-aware reply draft via Nemotron
 * 5. Runs through policy guardrail → saves AIDraft
 */
import { nim, NEMOTRON_NANO, NEMOTRON_SUPER } from "@/server/ai/client";
import { retrieveMemories } from "@/server/ai/memory/store";
import { evaluatePolicy } from "@/server/ai/guardrails/policy-engine";
import { db } from "@/lib/prisma";
import type { GmailEmail } from "./reader";

interface EmailClassification {
  type: "COMPLAINT" | "INQUIRY" | "PROPOSAL_REQUEST" | "FOLLOW_UP" | "SPAM" | "OTHER";
  priority: "HIGH" | "MEDIUM" | "LOW";
  sentiment: "POSITIVE" | "NEUTRAL" | "NEGATIVE";
  needsReply: boolean;
  summary: string;
}

async function classifyEmail(email: GmailEmail): Promise<EmailClassification> {
  const prompt = `Analyze this email and return JSON only:

From: ${email.from}
Subject: ${email.subject}
Body: ${email.body.slice(0, 800)}

Return exactly this JSON shape:
{"type":"INQUIRY","priority":"MEDIUM","sentiment":"NEUTRAL","needsReply":true,"summary":"one-line summary in Traditional Chinese"}

Valid types: COMPLAINT, INQUIRY, PROPOSAL_REQUEST, FOLLOW_UP, SPAM, OTHER`;

  const resp = await nim.chat.completions.create({
    model: NEMOTRON_NANO,
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
    max_tokens: 200,
    temperature: 0.1,
  });

  try {
    return JSON.parse(resp.choices[0].message.content ?? "{}") as EmailClassification;
  } catch {
    return { type: "OTHER", priority: "LOW", sentiment: "NEUTRAL", needsReply: true, summary: email.snippet };
  }
}

async function generateReply(
  email: GmailEmail,
  classification: EmailClassification,
  memories: { content: string; type: string }[],
  clientName: string
): Promise<string> {
  const memorySummary = memories.length > 0
    ? memories.map((m) => `- [${m.type}] ${m.content}`).join("\n")
    : "（無歷史記憶）";

  const systemPrompt = `你是 NemoClaw AI 業務助理，協助撰寫專業的繁體中文商業郵件回覆。
你的回覆風格：專業、有溫度、簡潔（不超過 200 字）。
根據客戶歷史記憶客製化回覆內容。`;

  const userPrompt = `請為以下郵件撰寫回覆草稿：

【來信資訊】
寄件人：${email.from}
主旨：${email.subject}
內容：${email.body.slice(0, 1000)}

【AI 分析】
類型：${classification.type} | 優先度：${classification.priority} | 摘要：${classification.summary}

【客戶 ${clientName} 的歷史記憶】
${memorySummary}

請直接撰寫回覆郵件內容（包含稱謂和結尾），不需要額外說明。`;

  const resp = await nim.chat.completions.create({
    model: NEMOTRON_SUPER,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    max_tokens: 600,
    temperature: 0.7,
  });

  return resp.choices[0].message.content ?? "";
}

export async function processEmail(userId: string, email: GmailEmail): Promise<{
  drafted: boolean;
  reason: string;
  draftId?: string;
}> {
  // Skip emails already processed
  const existing = await db.interaction.findFirst({
    where: { externalId: email.id },
  });
  if (existing) return { drafted: false, reason: "already_processed" };

  // 1. Classify
  const classification = await classifyEmail(email);

  if (!classification.needsReply || classification.type === "SPAM") {
    return { drafted: false, reason: `skipped:${classification.type}` };
  }

  // 2. Find matching client by sender email
  const client = await db.client.findFirst({
    where: { userId, email: email.fromEmail },
  });

  // 3. Retrieve memories (if client found)
  let memories: { content: string; type: string }[] = [];
  if (client) {
    memories = await retrieveMemories({
      query: `${email.subject} ${email.body.slice(0, 200)}`,
      userId,
      clientId: client.id,
      limit: 5,
    });
  }

  // 4. Generate reply
  const replyContent = await generateReply(
    email,
    classification,
    memories,
    client?.name ?? email.fromEmail
  );

  // 5. Record interaction
  const interaction = await db.interaction.create({
    data: {
      clientId: client?.id ?? (await getOrCreateUnknownClient(userId, email)),
      type: "EMAIL",
      subject: email.subject,
      content: email.body.slice(0, 5000),
      direction: "INBOUND",
      channel: "gmail",
      externalId: email.id,
      occurredAt: new Date(email.date || Date.now()),
    },
  });

  // 6. Policy evaluation
  const draftType = classification.type === "PROPOSAL_REQUEST" ? "PROPOSAL" : "EMAIL_REPLY";
  const subject = `Re: ${email.subject}`;
  const policy = evaluatePolicy(
    { type: draftType as any, content: replyContent, subject },
    client ?? { status: "ACTIVE", createdAt: new Date(), lastContactAt: null } as any
  );

  // 7. Save draft
  const draft = await db.aIDraft.create({
    data: {
      userId,
      clientId: interaction.clientId,
      interactionId: interaction.id,
      type: draftType as any,
      subject,
      content: replyContent,
      status: policy.autoSend ? "APPROVED" : "PENDING",
      context: {
        gmailId: email.id,
        fromEmail: email.fromEmail,
        classificationType: classification.type,
        classificationPriority: classification.priority,
        classificationSentiment: classification.sentiment,
        classificationSummary: classification.summary,
        policyReason: policy.reason,
        riskLevel: policy.riskLevel,
        memoriesUsed: memories.length,
      },
    },
  });

  return { drafted: true, reason: policy.reason, draftId: draft.id };
}

async function getOrCreateUnknownClient(userId: string, email: GmailEmail): Promise<string> {
  // Try to find by email first
  let client = await db.client.findFirst({
    where: { userId, email: email.fromEmail },
  });

  if (!client) {
    // Parse name from "From" header e.g. "John Doe <john@example.com>"
    const nameMatch = email.from.match(/^([^<]+)</);
    const name = nameMatch ? nameMatch[1].trim() : email.fromEmail;

    client = await db.client.create({
      data: {
        userId,
        name,
        email: email.fromEmail,
        status: "PROSPECT",
      },
    });
  }

  return client.id;
}
