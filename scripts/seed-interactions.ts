/**
 * Seed realistic client interactions for demo richness.
 * Run: npx tsx scripts/seed-interactions.ts
 *
 * This adds Interaction rows linked to clients + their active projects.
 * Each project gets 3-6 interactions across email/meeting/note/LINE.
 */
import { PrismaClient, InteractionType, Direction } from "@prisma/client";

const db = new PrismaClient();

interface SeedInteraction {
  type: InteractionType;
  direction: Direction;
  subject?: string;
  content: string;
  daysAgo: number;
  channel: string;
  sentimentScore?: number;
}

interface ProjectScript {
  projectTitle: string;
  interactions: SeedInteraction[];
}

const SCRIPTS: ProjectScript[] = [
  {
    projectTitle: "好食在品牌官網 + 訂位系統",
    interactions: [
      {
        type: "EMAIL",
        direction: "INBOUND",
        subject: "初次接觸 — 想做品牌官網",
        content: "你好，我們是好食在餐飲集團，目前有 7 家連鎖店。想找你們做一個整合的品牌官網 + 線上訂位系統，預算大概在 100-150 萬之間。",
        daysAgo: 28,
        channel: "email",
        sentimentScore: 60,
      },
      {
        type: "MEETING",
        direction: "OUTBOUND",
        subject: "需求訪談會議",
        content: "客戶確認需求：1) 整合 UberEats/FoodPanda 外送 2) 多分店餐點同步 3) CMS 後台 4) 響應式設計。會後共識報價區間 120 萬。",
        daysAgo: 24,
        channel: "meeting",
        sentimentScore: 75,
      },
      {
        type: "EMAIL",
        direction: "OUTBOUND",
        subject: "正式提案書與報價",
        content: "附上完整提案與報價單。重點：120 萬含 3 個月維護、可分兩期付款（簽約 60% + 上線 40%）。預計 8 月底交付。",
        daysAgo: 21,
        channel: "email",
      },
      {
        type: "LINE",
        direction: "INBOUND",
        subject: "客戶 LINE 詢問",
        content: "想問一下如果加 LINE Login 整合會額外加多少？另外希望能多支援一個分店的 POS。",
        daysAgo: 14,
        channel: "line",
        sentimentScore: 50,
      },
      {
        type: "NOTE",
        direction: "OUTBOUND",
        content: "客戶側回饋設計稿 v2 通過，繼續進入前端實作。團隊已進入 sprint 2。",
        daysAgo: 7,
        channel: "internal",
      },
      {
        type: "MEETING",
        direction: "OUTBOUND",
        subject: "進度同步會 (Sprint 3)",
        content: "目前完成 60% 前端、CMS 後台基本框架。下週進入 UberEats API 串接測試。",
        daysAgo: 2,
        channel: "meeting",
        sentimentScore: 70,
      },
    ],
  },
  {
    projectTitle: "Glow 美學品牌重塑 (VI + 官網)",
    interactions: [
      {
        type: "BUSINESS_CARD",
        direction: "INBOUND",
        subject: "在 Glow 開幕活動認識",
        content: "在客戶辦的 VIP 派對換到名片。Glow 美學的品牌總監。",
        daysAgo: 35,
        channel: "in-person",
        sentimentScore: 80,
      },
      {
        type: "EMAIL",
        direction: "OUTBOUND",
        subject: "後續聯繫 + 服務簡介",
        content: "派對之後寄了我們的作品集 + 服務範圍。希望能進一步聊聊品牌重塑。",
        daysAgo: 33,
        channel: "email",
      },
      {
        type: "MEETING",
        direction: "OUTBOUND",
        subject: "Brand Discovery Workshop",
        content: "進行了 2 小時的品牌 discovery。客戶希望新 CI 更年輕、更國際化，目標 30+ 女性。確定方向後給報價。",
        daysAgo: 26,
        channel: "meeting",
        sentimentScore: 85,
      },
      {
        type: "EMAIL",
        direction: "OUTBOUND",
        subject: "報價單與時程表",
        content: "VI + 官網 + 預約系統打包價 45 萬。預計 8 週交付。",
        daysAgo: 19,
        channel: "email",
      },
      {
        type: "NOTE",
        direction: "OUTBOUND",
        content: "客戶同意我方提案，準備簽約。律師已準備合約樣本。",
        daysAgo: 10,
        channel: "internal",
      },
    ],
  },
  {
    projectTitle: "Urban Threads 跨境電商平台",
    interactions: [
      {
        type: "EMAIL",
        direction: "INBOUND",
        subject: "Shopify 客製化需求",
        content: "我們是 Urban Threads，做美式街頭服飾。需要 Shopify Plus 客製化主題 + 多國金流串接。預算 250-300 萬。",
        daysAgo: 60,
        channel: "email",
        sentimentScore: 65,
      },
      {
        type: "MEETING",
        direction: "OUTBOUND",
        subject: "技術評估會議",
        content: "確認規格：日本/韓國/東南亞 4 國運費規則、Stripe + 在地支付 + IPN 自動對帳。技術可行。",
        daysAgo: 55,
        channel: "meeting",
        sentimentScore: 70,
      },
      {
        type: "EMAIL",
        direction: "OUTBOUND",
        subject: "提案 v1",
        content: "正式提案 280 萬，分四期付款。包含 6 個月維護與 SLA。",
        daysAgo: 50,
        channel: "email",
      },
      {
        type: "MEETING",
        direction: "OUTBOUND",
        subject: "kick-off 會議",
        content: "Sprint 0 啟動，2 週 sprint cycle。目前完成設計稿 30%。",
        daysAgo: 30,
        channel: "meeting",
      },
      {
        type: "NOTE",
        direction: "OUTBOUND",
        content: "Stripe Connect 設定完成，已串接日本/韓國市場。進入 UAT。",
        daysAgo: 5,
        channel: "internal",
      },
    ],
  },
  {
    projectTitle: "茶香官網 + 線上訂位",
    interactions: [
      {
        type: "EMAIL",
        direction: "INBOUND",
        subject: "詢問品牌官網",
        content: "我們是茶香連鎖（手搖飲），目前 15 家門市。想做品牌官網 + LINE 線上訂位。",
        daysAgo: 18,
        channel: "email",
        sentimentScore: 55,
      },
      {
        type: "MEETING",
        direction: "OUTBOUND",
        subject: "視訊需求訪談",
        content: "客戶營運經理。需求：LINE 整合是必須、會員集點、外送選單管理。預算未明確。",
        daysAgo: 15,
        channel: "meeting",
        sentimentScore: 60,
      },
      {
        type: "EMAIL",
        direction: "OUTBOUND",
        subject: "服務方案三選一",
        content: "提供基本版 80 萬 / 標準版 150 萬 / 進階版 250 萬。客戶傾向標準版。",
        daysAgo: 8,
        channel: "email",
      },
      {
        type: "LINE",
        direction: "INBOUND",
        subject: "預算討論",
        content: "150 萬有點高，可以分期嗎？另外想問外送 API 是不是另外計算？",
        daysAgo: 3,
        channel: "line",
        sentimentScore: 40,
      },
    ],
  },
  {
    projectTitle: "Vita BioTech 投資人關係網站",
    interactions: [
      {
        type: "EMAIL",
        direction: "INBOUND",
        subject: "高端 IR 網站需求",
        content: "我們是 Vita BioTech 生技投資，即將申請上市。需要一個高端的 IR 投資人關係網站，雙語、有路演影片區、投資人專區。",
        daysAgo: 90,
        channel: "email",
        sentimentScore: 70,
      },
      {
        type: "MEETING",
        direction: "OUTBOUND",
        subject: "正式提案會議 (含 CFO)",
        content: "客戶 CFO + 投資總監一起聽提案。我方展示 3 個類似 IR 網站案例，客戶反應正面。",
        daysAgo: 80,
        channel: "meeting",
        sentimentScore: 85,
      },
      {
        type: "EMAIL",
        direction: "OUTBOUND",
        subject: "正式報價 + SOW",
        content: "報價 800 萬，含中英雙語、SEC compliant 投資人專區、視訊路演平台、4 個月交付。",
        daysAgo: 65,
        channel: "email",
      },
      {
        type: "MEETING",
        direction: "OUTBOUND",
        subject: "議價會議",
        content: "客戶希望降到 650 萬。我方說明 SEC 合規部分無法砍。最後共識 750 萬，刪掉視訊路演功能。",
        daysAgo: 45,
        channel: "meeting",
        sentimentScore: 65,
      },
      {
        type: "EMAIL",
        direction: "OUTBOUND",
        subject: "修訂版 SOW",
        content: "已調整成 750 萬。等客戶法務 review 合約。",
        daysAgo: 25,
        channel: "email",
      },
      {
        type: "NOTE",
        direction: "OUTBOUND",
        content: "客戶法務團隊調整合約條款中，預計下週進入簽約階段。",
        daysAgo: 4,
        channel: "internal",
      },
    ],
  },
  {
    projectTitle: "Mindful Academy 學員管理系統",
    interactions: [
      {
        type: "BUSINESS_CARD",
        direction: "INBOUND",
        subject: "教育展換到名片",
        content: "在教育產業展覽認識客戶。Mindful Academy 是靜心冥想教育機構。",
        daysAgo: 42,
        channel: "in-person",
        sentimentScore: 70,
      },
      {
        type: "EMAIL",
        direction: "OUTBOUND",
        subject: "需求單建立",
        content: "客戶需求：學員 LMS、課程管理、自動發證書、Zoom 整合、付款金流。",
        daysAgo: 38,
        channel: "email",
      },
      {
        type: "MEETING",
        direction: "OUTBOUND",
        subject: "提案展示",
        content: "展示參考案例 + 提案 200 萬 / 6 個月交付。客戶表示願意考慮。",
        daysAgo: 30,
        channel: "meeting",
        sentimentScore: 75,
      },
      {
        type: "EMAIL",
        direction: "INBOUND",
        subject: "問是否能加直播教室",
        content: "想問如果加直播教室功能（500 人同時）會增加多少？",
        daysAgo: 7,
        channel: "email",
        sentimentScore: 70,
      },
    ],
  },
  {
    projectTitle: "工業 4.0 戰情看板",
    interactions: [
      {
        type: "EMAIL",
        direction: "INBOUND",
        subject: "工業 4.0 看板需求",
        content: "我是工業 4.0 顧問，客戶是傳產製造廠。需要一個即時戰情看板，整合 MES + IoT sensor 資料可視化。",
        daysAgo: 14,
        channel: "email",
      },
      {
        type: "NOTE",
        direction: "OUTBOUND",
        content: "尚在初步詢問階段，已寄出評估問卷，等待客戶回覆。",
        daysAgo: 12,
        channel: "internal",
      },
    ],
  },
];

async function main() {
  const user = await db.user.findFirst();
  if (!user) {
    console.error("❌ No user found.");
    process.exit(1);
  }
  console.log(`Seeding interactions for: ${user.email}\n`);

  let total = 0;
  for (const script of SCRIPTS) {
    const project = await db.project.findFirst({
      where: { userId: user.id, title: script.projectTitle },
      include: { client: true },
    });
    if (!project) {
      console.warn(`⚠️  skip — project not found: ${script.projectTitle}`);
      continue;
    }
    console.log(`📋 ${script.projectTitle} (${project.client.name})`);
    for (const i of script.interactions) {
      const occurredAt = new Date(Date.now() - i.daysAgo * 86400_000);
      // Avoid duplicates by subject+content
      const existing = await db.interaction.findFirst({
        where: {
          clientId: project.clientId,
          projectId: project.id,
          subject: i.subject ?? null,
          content: i.content,
        },
      });
      if (existing) {
        continue;
      }
      await db.interaction.create({
        data: {
          clientId: project.clientId,
          projectId: project.id,
          type: i.type,
          direction: i.direction,
          subject: i.subject,
          content: i.content,
          channel: i.channel,
          occurredAt,
          sentimentScore: i.sentimentScore,
        },
      });
      total++;
      console.log(`  ${i.direction === "INBOUND" ? "↘" : "↗"} ${i.type.padEnd(7)} | ${i.daysAgo}d ago | ${(i.subject ?? i.content).slice(0, 50)}`);
    }
    // Update lastContactAt on client
    await db.client.update({
      where: { id: project.clientId },
      data: { lastContactAt: new Date() },
    });
  }

  console.log(`\n✅ Done — ${total} interactions created`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
