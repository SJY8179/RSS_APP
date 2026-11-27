import { CATEGORIES, CATEGORY_IDS } from "./categories";
import { toSearchParams } from "./query";
import { SITE_NAME } from "./site";
import type { Company, FeedQuery } from "./types";

function withQuery(path: string, query: FeedQuery): string {
  const search = toSearchParams(query).toString();
  return search ? `${path}?${search}` : path;
}

export function feedPath(query: FeedQuery): string {
  return withQuery("/feed.xml", query);
}

export function itemsPath(query: FeedQuery): string {
  return withQuery("/api/items", query);
}

/** 기업 하나만 담은 피드. 금융위원회 보도자료와 관심 산업은 넣지 않는다. */
export function companyQuery(base: FeedQuery, company: Company): FeedQuery {
  return { companies: [company], industries: [], categories: base.categories, includeFsc: false };
}

/** 피드 제목. 예: 관심기업 피드: KB국민은행, 하나은행 외 2곳 */
export function feedTitle(query: FeedQuery): string {
  const subjects = [...query.companies.map((company) => company.name), ...query.industries];
  if (query.includeFsc) subjects.push("금융위원회");
  if (subjects.length === 0) return SITE_NAME;

  const shown = subjects.slice(0, 2).join(", ");
  const rest = subjects.length - 2;
  const scope = rest > 0 ? `${shown} 외 ${rest}곳` : shown;
  const categories =
    query.categories.length < CATEGORY_IDS.length
      ? ` (${query.categories.map((id) => CATEGORIES[id].label).join(", ")})`
      : "";
  return `${SITE_NAME}: ${scope}${categories}`;
}
