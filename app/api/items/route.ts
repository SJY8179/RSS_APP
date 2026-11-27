import { NextResponse, type NextRequest } from "next/server";
import { cacheControlFor, getFeed, isFixtureMode } from "@/lib/feed-service";
import { isEmptyQuery, parseFeedQuery } from "@/lib/query";
import type { ItemsResponse } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(request: NextRequest): Promise<Response> {
  const query = parseFeedQuery(request.nextUrl.searchParams);

  try {
    const result = isEmptyQuery(query)
      ? { items: [], sources: [], generatedAt: new Date().toISOString() }
      : await getFeed(query);
    const body: ItemsResponse = { ...result, query, fixtures: isFixtureMode() };
    return NextResponse.json(body, { headers: { "cache-control": cacheControlFor(result) } });
  } catch (error) {
    console.error("[api/items] 목록 생성 실패", error);
    return NextResponse.json(
      { error: "목록을 만들지 못했습니다. 잠시 뒤 다시 요청해 주세요." },
      { status: 500, headers: { "cache-control": "no-store" } },
    );
  }
}
