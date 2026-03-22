import { NextResponse } from "next/server";
// Escrow feature removed — charge is now a no-op
export async function POST() {
  return NextResponse.json({ success: true, skipped: true });
}