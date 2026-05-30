import { NextRequest, NextResponse } from "next/server";
import { sendLinePush } from "@/lib/line";

interface PushBody {
  userId?: string;
  text?: string;
}

export async function POST(req: NextRequest) {
  const bridgeSecret = process.env.BRIDGE_SECRET;
  const provided = req.headers.get("x-bridge-secret");

  if (!bridgeSecret || provided !== bridgeSecret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: PushBody;
  try {
    body = (await req.json()) as PushBody;
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const { userId, text } = body;
  if (!userId || !text) {
    return NextResponse.json(
      { error: "userId and text required" },
      { status: 400 }
    );
  }

  await sendLinePush(userId, text, process.env.LINE_CHANNEL_ACCESS_TOKEN);

  return NextResponse.json({ ok: true });
}
