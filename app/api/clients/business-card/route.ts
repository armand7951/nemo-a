import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import { extractBusinessCard } from "@/server/ai/ocr/business-card";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("image") as File | null;
  if (!file) {
    return NextResponse.json({ error: "No image provided" }, { status: 400 });
  }

  // Convert to base64
  const bytes = await file.arrayBuffer();
  const base64 = Buffer.from(bytes).toString("base64");
  const mimeType = file.type || "image/jpeg";

  // Extract card data via NVIDIA vision model
  const cardData = await extractBusinessCard(base64, mimeType);

  // Find or create client
  let client;
  let isNew = true;

  if (cardData.email) {
    // Check if a client with this email already exists under the current user
    const existing = await db.client.findFirst({
      where: { userId: session.user.id, email: cardData.email },
    });

    if (existing) {
      isNew = false;
      client = await db.client.update({
        where: { id: existing.id },
        data: {
          company: cardData.company ?? existing.company,
          position: cardData.position ?? existing.position,
          phone: cardData.phone ?? existing.phone,
          sourceType: "BUSINESS_CARD",
        },
      });
    }
  }

  if (!client) {
    client = await db.client.create({
      data: {
        userId: session.user.id,
        name: cardData.name,
        email: cardData.email,
        company: cardData.company,
        position: cardData.position,
        phone: cardData.phone,
        status: "PROSPECT",
        sourceType: "BUSINESS_CARD",
        notes: cardData.notes,
      },
    });
  }

  // Store a relationship memory for this contact
  await db.memory.create({
    data: {
      userId: session.user.id,
      clientId: client.id,
      type: "RELATIONSHIP",
      content: `透過名片掃描建檔。職稱：${cardData.position ?? "未知"}，公司：${cardData.company ?? "未知"}`,
      importance: 6,
      source: "business_card_scan",
      tags: ["名片", "新客戶"],
    },
  });

  // Generate a welcome email draft when we have an email address
  let draftId: string | undefined;
  if (cardData.email) {
    const { nim, NEMOTRON_NANO } = await import("@/server/ai/client");
    const welcomeResp = await nim.chat.completions.create({
      model: NEMOTRON_NANO,
      messages: [
        {
          role: "user",
          content: `請為剛掃描名片的新認識聯絡人撰寫一封簡短的繁體中文問候信（100字以內）：
姓名：${cardData.name}
公司：${cardData.company ?? ""}
職稱：${cardData.position ?? ""}

信件要溫暖、專業，表達很高興認識對方，並簡短介紹 NemoClaw 可以提供的協助。結尾簽名：NemoClaw 團隊`,
        },
      ],
      max_tokens: 250,
      temperature: 0.7,
    });

    const welcomeContent = welcomeResp.choices[0].message.content ?? "";
    if (welcomeContent) {
      const draft = await db.aIDraft.create({
        data: {
          userId: session.user.id,
          clientId: client.id,
          type: "EMAIL_FOLLOWUP",
          subject: `很高興認識您，${cardData.name}`,
          content: welcomeContent,
          status: "PENDING",
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          context: JSON.parse(JSON.stringify({ source: "business_card_scan", cardData })),
        },
      });
      draftId = draft.id;
    }
  }

  return NextResponse.json({
    success: true,
    client: { id: client.id, name: client.name, email: client.email },
    cardData,
    draftId,
    isNew,
  });
}
