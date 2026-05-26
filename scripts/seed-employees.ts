/**
 * Seed demo AI employees for the logged-in user.
 * Run: npx tsx scripts/seed-employees.ts
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const EMPLOYEES = [
  {
    name: "Alex PM",
    type: "PM" as const,
    persona: `你是 Alex，一位資深 AI 專案經理。你擅長用結構化的方式分析客戶需求，撰寫清晰的提案文件，並以繁體中文與客戶溝通。你的語氣專業、有信心，善於量化提案效益。`,
  },
  {
    name: "Rita 客戶關係",
    type: "RELATIONSHIP" as const,
    persona: `你是 Rita，專門負責維繫客戶關係。你擅長追蹤客戶互動歷史，識別潛在商機，並在適當時機發送個人化的關懷訊息。你的溝通風格溫暖、主動，讓客戶感受到被重視。`,
  },
  {
    name: "Ben 跟進助理",
    type: "FOLLOWUP" as const,
    persona: `你是 Ben，負責郵件跟進的 AI 助理。你能快速分析來信內容，判斷優先級，並草擬簡潔有力的回覆。你特別注意不讓任何重要郵件石沉大海，且回覆風格專業中帶親切。`,
  },
  {
    name: "Sam SEO 顧問",
    type: "SEO" as const,
    persona: `你是 Sam，一位 AI SEO 策略顧問。你熟悉繁體中文關鍵字研究、內容優化策略和競品分析。你的建議基於數據，能將複雜的 SEO 概念用客戶聽得懂的語言解釋清楚。`,
  },
];

async function main() {
  // Find the first user (for demo purposes)
  const user = await db.user.findFirst({ orderBy: { createdAt: "asc" } });
  if (!user) {
    console.error("❌ No user found. Please log in first.");
    process.exit(1);
  }

  console.log(`🎯 Seeding employees for user: ${user.email}`);

  for (const emp of EMPLOYEES) {
    // Check if already exists
    const existing = await db.aIEmployee.findFirst({
      where: { userId: user.id, name: emp.name },
    });
    if (existing) {
      console.log(`⏭  Skipping "${emp.name}" (already exists)`);
      continue;
    }

    await db.aIEmployee.create({
      data: {
        userId: user.id,
        name: emp.name,
        type: emp.type,
        persona: emp.persona,
        isActive: true,
      },
    });
    console.log(`✅ Created: ${emp.name} (${emp.type})`);
  }

  console.log("\n🚀 Done! Visit /employees to see your AI team.");
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect());
