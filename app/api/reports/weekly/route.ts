import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import { nim, NEMOTRON_SUPER } from "@/server/ai/client";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // Gather data for the week
  const [clients, interactions, drafts, projects] = await Promise.all([
    db.client.count({ where: { userId } }),
    db.interaction.findMany({
      where: { client: { userId }, occurredAt: { gte: sevenDaysAgo } },
      include: { client: { select: { name: true } } },
      orderBy: { occurredAt: "desc" },
    }),
    db.aIDraft.findMany({
      where: { userId, createdAt: { gte: sevenDaysAgo } },
      include: { client: { select: { name: true } } },
    }),
    db.project.findMany({
      where: { userId },
      include: { client: { select: { name: true } } },
    }),
  ]);

  const newClients = await db.client.findMany({
    where: { userId, createdAt: { gte: sevenDaysAgo } },
    select: { name: true, company: true, sourceType: true },
  });

  const sentDrafts = drafts.filter(d => d.status === "SENT");
  const pendingDrafts = drafts.filter(d => d.status === "PENDING");
  const activeProjects = projects.filter(p => !["COMPLETED", "CANCELLED"].includes(p.stage));

  // Generate AI summary
  const summaryPrompt = `請用繁體中文生成一份本週業務週報摘要（200字以內，條列式）：

本週數據：
- 總客戶數：${clients}
- 本週新客戶：${newClients.map(c => c.name).join("、") || "無"}
- 本週互動：${interactions.length} 次
- AI 發送信件：${sentDrafts.length} 封
- 待審核草稿：${pendingDrafts.length} 封
- 進行中案件：${activeProjects.length} 件
- 案件列表：${activeProjects.map(p => `${p.title}(${p.stage})`).join("、") || "無"}

請包含：重點成果、需要注意的事項、下週建議行動。格式：標題 + 條列重點。`;

  const resp = await nim.chat.completions.create({
    model: NEMOTRON_SUPER,
    messages: [{ role: "user", content: summaryPrompt }],
    max_tokens: 400,
    temperature: 0.5,
  });

  const summary = resp.choices[0].message.content ?? "";

  return NextResponse.json({
    weekOf: sevenDaysAgo.toLocaleDateString("zh-TW"),
    stats: {
      totalClients: clients,
      newClients: newClients.length,
      interactions: interactions.length,
      sentEmails: sentDrafts.length,
      pendingDrafts: pendingDrafts.length,
      activeProjects: activeProjects.length,
    },
    newClientsList: newClients,
    activeProjectsList: activeProjects.map(p => ({ title: p.title, stage: p.stage, client: p.client.name })),
    summary,
  });
}
