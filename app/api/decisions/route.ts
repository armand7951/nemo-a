import { NextRequest, NextResponse } from "next/server";

const PM_BRIDGE_URL = process.env.PM_BRIDGE_URL ?? "";
const PM_BRIDGE_SECRET = process.env.PM_BRIDGE_SECRET ?? "";

// GET /api/decisions — list all escalations (pending + resolved)
export async function GET(_req: NextRequest) {
  if (!PM_BRIDGE_URL || !PM_BRIDGE_SECRET) {
    return NextResponse.json({ items: [], count: 0, error: "bridge not configured" });
  }

  try {
    const res = await fetch(`${PM_BRIDGE_URL}/pending`, {
      headers: { Authorization: `Bearer ${PM_BRIDGE_SECRET}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      return NextResponse.json({ items: [], count: 0, error: `bridge ${res.status}` });
    }
    return NextResponse.json(await res.json());
  } catch (e: any) {
    return NextResponse.json({
      items: [],
      count: 0,
      error: e.name === "TimeoutError" ? "bridge timeout" : "bridge unreachable",
    });
  }
}
