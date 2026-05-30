import { NextRequest, NextResponse } from "next/server";

const PM_BRIDGE_URL = process.env.PM_BRIDGE_URL ?? "";
const PM_BRIDGE_SECRET = process.env.PM_BRIDGE_SECRET ?? "";

function badConfig() {
  return NextResponse.json({ error: "bridge not configured" }, { status: 503 });
}

// GET /api/decisions/[esc_id] — fetch detail
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ esc_id: string }> }
) {
  if (!PM_BRIDGE_URL || !PM_BRIDGE_SECRET) return badConfig();
  const { esc_id } = await params;

  try {
    const res = await fetch(`${PM_BRIDGE_URL}/pending/${esc_id}`, {
      headers: { Authorization: `Bearer ${PM_BRIDGE_SECRET}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (res.status === 404) {
      return NextResponse.json({ error: "not found" }, { status: 404 });
    }
    if (!res.ok) {
      return NextResponse.json({ error: `bridge ${res.status}` }, { status: 502 });
    }
    return NextResponse.json(await res.json());
  } catch (e: any) {
    return NextResponse.json(
      { error: e.name === "TimeoutError" ? "bridge timeout" : "bridge unreachable" },
      { status: 504 }
    );
  }
}

// POST /api/decisions/[esc_id] — submit decision
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ esc_id: string }> }
) {
  if (!PM_BRIDGE_URL || !PM_BRIDGE_SECRET) return badConfig();
  const { esc_id } = await params;

  let body: { action?: string; armand_note?: string; client_reply?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const action = body.action ?? "custom";
  if (!["approve", "reject", "custom"].includes(action)) {
    return NextResponse.json({ error: "invalid action" }, { status: 400 });
  }

  try {
    const res = await fetch(`${PM_BRIDGE_URL}/decision`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${PM_BRIDGE_SECRET}`,
      },
      body: JSON.stringify({
        esc_id,
        action,
        armand_note: body.armand_note ?? "",
        client_reply: body.client_reply ?? "",
      }),
      signal: AbortSignal.timeout(90_000),
    });

    if (!res.ok) {
      const txt = await res.text();
      return NextResponse.json(
        { error: `bridge ${res.status}: ${txt}` },
        { status: 502 }
      );
    }
    return NextResponse.json(await res.json());
  } catch (e: any) {
    return NextResponse.json(
      { error: e.name === "TimeoutError" ? "bridge timeout" : "bridge unreachable" },
      { status: 504 }
    );
  }
}
