import { isDailyLevel } from "@/lib/difficulty";
import { NextResponse } from "next/server";
import { getDailyPuzzle } from "@/lib/puzzles";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const level = searchParams.get("level");
  return NextResponse.json(getDailyPuzzle(new Date(), isDailyLevel(level) ? level : "medium"));
}
