import { NextRequest, NextResponse } from "next/server";

const PM_BRIDGE_URL = process.env.PM_BRIDGE_URL ?? "";
const PM_BRIDGE_SECRET = process.env.PM_BRIDGE_SECRET ?? "";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  if (!PM_BRIDGE_URL || !PM_BRIDGE_SECRET) {
    return NextResponse.json({ messages: [], count: 0 });
  }

  const { token } = await params;
  try {
    const res = await fetch(`${PM_BRIDGE_URL}/poll/${encodeURIComponent(token)}`, {
      headers: { Authorization: `Bearer ${PM_BRIDGE_SECRET}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      return NextResponse.json({ messages: [], count: 0 });
    }
    return NextResponse.json(await res.json());
  } catch {
    return NextResponse.json({ messages: [], count: 0 });
  }
}
