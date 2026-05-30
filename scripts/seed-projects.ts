/**
 * Seed realistic demo projects + clients for testing the project dashboard.
 * Run: npx tsx scripts/seed-projects.ts
 */
import { PrismaClient, ProjectStage, ClientStatus } from "@prisma/client";

const db = new PrismaClient();

interface SeedClient {
  name: string;
  company?: string;
  email?: string;
  industry?: string;
  phone?: string;
  position?: string;
  status?: ClientStatus;
  sourceType?: string;
}

interface SeedProject {
  clientName: string;            // match the SeedClient.name
  title: string;
  description: string;
  stage: ProjectStage;
  value: number;                 // NT$ in cents? No — use raw NT$ (we treat field as TWD)
  daysAheadDue?: number | null;  // due date relative to today
  daysAgoCompleted?: number | null;
  tags?: string[];
}

const CLIENTS: SeedClient[] = [
  {
    name: "林大豪",
    company: "好食在餐飲集團",
    email: "darren@hosfood.tw",
    industry: "餐飲連鎖",
    phone: "0912-345-678",
    position: "創辦人",
    status: "VIP",
    sourceType: "LINE",
  },
  {
    name: "王思婷",
    company: "Glow 美學",
    email: "tina@glowbeauty.tw",
    industry: "美容醫美",
    phone: "0922-111-222",
    position: "品牌總監",
    status: "ACTIVE",
    sourceType: "BUSINESS_CARD",
  },
  {
    name: "蔡明翰",
    company: "Urban Threads",
    email: "ming@urbanthreads.co",
    industry: "服飾電商",
    phone: "0933-555-777",
    position: "執行長",
    status: "ACTIVE",
    sourceType: "BUSINESS_CARD",
  },
  {
    name: "陳俊豪",
    company: "茶香連鎖",
    email: "junhao@teaaroma.tw",
    industry: "手搖飲連鎖",
    phone: "0955-888-999",
    position: "營運經理",
    status: "ACTIVE",
    sourceType: "EMAIL",
  },
  {
    name: "黃文鈞",
    company: "Vita BioTech",
    email: "wenjun@vita-bio.com",
    industry: "生技投資",
    phone: "0966-123-456",
    position: "投資總監",
    status: "VIP",
    sourceType: "MANUAL",
  },
  {
    name: "鄭佩芳",
    company: "Mindful Academy",
    email: "peifang@mindful.edu.tw",
    industry: "教育訓練",
    phone: "0977-654-321",
    position: "創辦人",
    status: "ACTIVE",
    sourceType: "BUSINESS_CARD",
  },
  {
    name: "李志強",
    company: "工業 4.0 顧問",
    email: "ali@i40.tw",
    industry: "製造顧問",
    phone: "0988-456-789",
    position: "資深顧問",
    status: "PROSPECT",
    sourceType: "EMAIL",
  },
];

const PROJECTS: SeedProject[] = [
  {
    clientName: "林大豪",
    title: "好食在品牌官網 + 訂位系統",
    description: "整合 7 家連鎖店的線上預訂、外送串接 UberEats / FoodPanda、CMS 餐點管理。",
    stage: "EXECUTING",
    value: 1_200_000,
    daysAheadDue: 35,
    tags: ["官網", "訂位", "外送整合"],
  },
  {
    clientName: "林大豪",
    title: "POS 系統升級 — 雙螢幕點餐機",
    description: "汰換舊的 POS 終端，導入雙螢幕點餐 + iPad 桌邊點餐。",
    stage: "COMPLETED",
    value: 600_000,
    daysAheadDue: -45,
    daysAgoCompleted: 30,
    tags: ["POS", "硬體"],
  },
  {
    clientName: "王思婷",
    title: "Glow 美學品牌重塑 (VI + 官網)",
    description: "全新 CI/VI 設計 + 響應式品牌官網，含預約系統與療程介紹。",
    stage: "CONTRACTED",
    value: 450_000,
    daysAheadDue: 50,
    tags: ["品牌", "官網", "VI"],
  },
  {
    clientName: "蔡明翰",
    title: "Urban Threads 跨境電商平台",
    description: "Shopify Plus 客製主題 + 自動化金流 + 多國運費規則。",
    stage: "EXECUTING",
    value: 2_800_000,
    daysAheadDue: 75,
    tags: ["電商", "Shopify", "跨境"],
  },
  {
    clientName: "陳俊豪",
    title: "茶香官網 + 線上訂位",
    description: "品牌官網翻新、整合 LINE 官方帳號預訂、會員集點。",
    stage: "PROPOSAL",
    value: 1_500_000,
    daysAheadDue: 90,
    tags: ["官網", "LINE 整合", "會員系統"],
  },
  {
    clientName: "黃文鈞",
    title: "Vita BioTech 投資人關係網站",
    description: "高端 IR 網站：投資人專區、線上路演、新聞稿管理、雙語 (中英)。",
    stage: "NEGOTIATION",
    value: 8_000_000,
    daysAheadDue: 100,
    tags: ["IR", "高端", "雙語"],
  },
  {
    clientName: "鄭佩芳",
    title: "Mindful Academy 學員管理系統",
    description: "課程管理 + 學員 LMS + 自動發證 + 視訊整合 (Zoom API)。",
    stage: "PROPOSAL",
    value: 2_000_000,
    daysAheadDue: 60,
    tags: ["LMS", "教育", "Zoom"],
  },
  {
    clientName: "李志強",
    title: "工業 4.0 戰情看板",
    description: "MES 資料即時可視化 dashboard，IoT sensor 整合。",
    stage: "INQUIRY",
    value: 3_500_000,
    daysAheadDue: 120,
    tags: ["IoT", "MES", "可視化"],
  },
  {
    clientName: "蔡明翰",
    title: "Urban Threads 海外擴張顧問",
    description: "原本想做東南亞市場顧問，後因客戶決策延後而取消。",
    stage: "CANCELLED",
    value: 800_000,
    daysAheadDue: null,
    tags: ["顧問", "海外擴張"],
  },
];

async function main() {
  const user = await db.user.findFirst();
  if (!user) {
    console.error("❌ No user found. Make sure at least one user is registered.");
    process.exit(1);
  }
  console.log(`Seeding for user: ${user.email}\n`);

  // 1. Upsert clients
  const clientIdByName: Record<string, string> = {};
  for (const c of CLIENTS) {
    const existing = await db.client.findFirst({
      where: { userId: user.id, name: c.name },
    });
    if (existing) {
      const updated = await db.client.update({
        where: { id: existing.id },
        data: {
          company: c.company ?? existing.company,
          email: c.email ?? existing.email,
          phone: c.phone ?? existing.phone,
          position: c.position ?? existing.position,
          status: c.status ?? existing.status,
          sourceType: c.sourceType ?? existing.sourceType,
        },
      });
      clientIdByName[c.name] = updated.id;
      console.log(`✏️  updated client: ${c.name} (${c.company})`);
    } else {
      const created = await db.client.create({
        data: {
          userId: user.id,
          name: c.name,
          company: c.company,
          email: c.email,
          phone: c.phone,
          position: c.position,
          status: c.status ?? "ACTIVE",
          sourceType: c.sourceType ?? "MANUAL",
        },
      });
      clientIdByName[c.name] = created.id;
      console.log(`✨ created client: ${c.name} (${c.company})`);
    }
  }

  console.log("");

  // 2. Upsert projects
  const now = new Date();
  let createdCount = 0;
  let updatedCount = 0;
  for (const p of PROJECTS) {
    const clientId = clientIdByName[p.clientName];
    if (!clientId) {
      console.warn(`⚠️  Skipping project '${p.title}' — client not found`);
      continue;
    }
    const dueDate =
      p.daysAheadDue !== null && p.daysAheadDue !== undefined
        ? new Date(now.getTime() + p.daysAheadDue * 86400_000)
        : null;
    const completedAt =
      p.daysAgoCompleted !== undefined && p.daysAgoCompleted !== null
        ? new Date(now.getTime() - p.daysAgoCompleted * 86400_000)
        : p.stage === "COMPLETED"
        ? new Date(now.getTime() - 14 * 86400_000)
        : null;

    const existing = await db.project.findFirst({
      where: { userId: user.id, title: p.title, clientId },
    });
    if (existing) {
      await db.project.update({
        where: { id: existing.id },
        data: {
          description: p.description,
          stage: p.stage,
          value: p.value,
          currency: "TWD",
          dueDate,
          completedAt,
          tags: p.tags ?? [],
        },
      });
      updatedCount++;
    } else {
      await db.project.create({
        data: {
          userId: user.id,
          clientId,
          title: p.title,
          description: p.description,
          stage: p.stage,
          value: p.value,
          currency: "TWD",
          dueDate,
          completedAt,
          tags: p.tags ?? [],
        },
      });
      createdCount++;
    }
    console.log(`  ${existing ? "✏️ " : "✨"} ${p.stage.padEnd(11)} | ${p.clientName.padEnd(6)} | ${p.title}`);
  }

  console.log("");
  console.log(`✅ Done — clients: ${CLIENTS.length}, projects: created ${createdCount}, updated ${updatedCount}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
