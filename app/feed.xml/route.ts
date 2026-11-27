import type { NextRequest } from "next/server";
import { cacheControlFor, getFeed } from "@/lib/feed-service";
import { feedTitle } from "@/lib/feed-url";
import { isEmptyQuery, parseFeedQuery } from "@/lib/query";
import { buildRss } from "@/lib/rss";
import { SITE_DESCRIPTION } from "@/lib/site";
import type { CollectResult } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(request: NextRequest): Promise<Response> {
  const query = parseFeedQuery(request.nextUrl.searchParams);
  const { origin, pathname, search } = request.nextUrl;

  try {
    const empty = isEmptyQuery(query);
    const result: CollectResult = empty
      ? { items: [], sources: [], generatedAt: new Date().toISOString() }
      : await getFeed(query);

    const xml = buildRss({
      title: feedTitle(query),
      description: empty ? "관심 기업을 추가한 뒤 만들어진 주소를 구독하세요." : SITE_DESCRIPTION,
      siteUrl: `${origin}/`,
      selfUrl: `${origin}${pathname}${search}`,
      generatedAt: new Date(result.generatedAt),
      items: result.items,
    });

    return new Response(xml, {
      headers: {
        "content-type": "application/rss+xml; charset=utf-8",
        "cache-control": cacheControlFor(result),
        "access-control-allow-origin": "*",
      },
    });
  } catch (error) {
    console.error("[feed.xml] 피드 생성 실패", error);
    return new Response("피드를 만들지 못했습니다. 잠시 뒤 다시 요청해 주세요.", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
