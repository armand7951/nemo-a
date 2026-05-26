/**
 * Seed demo memories for the first client.
 * Run: npx tsx scripts/seed-memories.ts
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function embedText(text: string): Promise<number[]> {
  const res = await fetch("https://integrate.api.nvidia.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.NVIDIA_API_KEY!}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "nvidia/nv-embedqa-e5-v5",
      input: text,
      input_type: "passage",
      truncate: "END",
    }),
  });
  const json = (await res.json()) as { data: { embedding: number[] }[] };
  return json.data[0].embedding;
}

async function main() {
  const user = await db.user.findFirst({ orderBy: { createdAt: "asc" } });
  if (!user) { console.error("No user"); process.exit(1); }

  const client = await db.client.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "asc" } });
  if (!client) { console.error("No client — create one first"); process.exit(1); }

  console.log(`🧠 Seeding memories for: ${client.name}`);

  const MEMORIES = [
    { type: "PREFERENCE" as const, content: "客戶偏好使用繁體中文溝通，技術文件也要中文版本" },
    { type: "INTERACTION" as const, content: "2024年3月初次見面：客戶表示目前使用人工管理 Excel 追蹤客戶，效率低下，希望數位化轉型" },
    { type: "DECISION" as const, content: "客戶明確表示預算上限 200 萬台幣，且希望在今年底前上線" },
    { type: "PREFERENCE" as const, content: "客戶非常重視資料安全，所有資料必須存放在台灣本地伺服器" },
    { type: "RELATIONSHIP" as const, content: "與 CEO 王小明直接對接，他同時也是技術背景出身，溝通可以用技術術語" },
    { type: "FEEDBACK" as const, content: "之前嘗試導入 Salesforce 失敗，原因是介面複雜、員工抗拒，這次希望 UI 簡單易用" },
  ];

  for (const m of MEMORIES) {
    const existing = await db.memory.findFirst({
      where: { userId: user.id, clientId: client.id, content: m.content },
    });
    if (existing) { console.log(`⏭  Skip: "${m.content.slice(0, 40)}..."`); continue; }

    console.log(`🔮 Embedding: "${m.content.slice(0, 50)}..."`);
    const embedding = await embedText(m.content);

    await db.$executeRawUnsafe(`
      INSERT INTO "Memory" (id, "userId", "clientId", type, content, embedding, source, tags, "createdAt", importance)
      VALUES (
        '${crypto.randomUUID()}',
        '${user.id}',
        '${client.id}',
        '${m.type}'::"MemoryType",
        $1,
        $2::vector,
        'manual',
        ARRAY[]::text[],
        NOW(),
        7
      )
    `, m.content, JSON.stringify(embedding));
    console.log(`✅ ${m.type}: ${m.content.slice(0, 50)}`);
  }

  console.log("\n🚀 Done! Memories are now embedded and searchable.");
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect());
