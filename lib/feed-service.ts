import { collectItems } from "./collect";
import { createFixtureFetcher } from "./sources/fixtures";
import { fetchText } from "./sources/http";
import type { CollectResult, FeedQuery } from "./types";

/** 예시 데이터 모드인지. 프로덕션 배포에서는 켜지지 않는다. */
export function isFixtureMode(): boolean {
  return process.env.FEED_SOURCE === "fixtures" && process.env.VERCEL_ENV !== "production";
}

export function getFeed(query: FeedQuery): Promise<CollectResult> {
  return collectItems(query, {
    fetchText: isFixtureMode() ? createFixtureFetcher() : fetchText,
  });
}

/** 피드와 목록 응답이 함께 쓰는 캐시 정책. CDN이 15분 동안 같은 주소 응답을 재사용한다. */
export const FEED_CACHE_CONTROL = "public, s-maxage=900, stale-while-revalidate=3600";

/** 검색 일부가 실패한 응답은 1분만 재사용해서 곧 다시 시도하게 한다. */
const RETRY_SOON_CACHE_CONTROL = "public, s-maxage=60, stale-while-revalidate=300";

export function cacheControlFor(result: CollectResult): string {
  return result.sources.some((source) => source.failures > 0) ? RETRY_SOON_CACHE_CONTROL : FEED_CACHE_CONTROL;
}
