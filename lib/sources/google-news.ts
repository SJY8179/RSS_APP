import type { CategoryId } from "../categories";

const ENDPOINT = "https://news.google.com/rss/search";

export interface SearchPlan {
  /** 이 검색이 주로 찾는 정보 종류. 분류의 기본값이 된다. */
  hint: CategoryId;
  /** 주제를 좁히는 낱말. OR로 묶는다. */
  terms: readonly string[];
  /** Google 뉴스 when: 연산자. 오래된 글이 드문 검색에만 쓴다. */
  recency?: "7d";
  /** 이보다 오래된 글은 버린다. */
  maxAgeDays: number;
}

/** 기업 하나에 대해 돌리는 검색. '최근 동향' 검색은 다른 종류로도 분류될 수 있어 항상 돌린다. */
export const COMPANY_SEARCHES: readonly SearchPlan[] = [
  { hint: "issue", terms: [], recency: "7d", maxAgeDays: 7 },
  { hint: "direction", terms: ["전략", "신사업", "투자", "진출", "협약", "출시"], maxAgeDays: 45 },
  { hint: "report", terms: ["실적", "전망", "목표주가", "리포트"], maxAgeDays: 45 },
  { hint: "values", terms: ["인재상", "조직문화", "핵심가치", "신년사", "경영철학"], maxAgeDays: 365 },
  { hint: "hiring", terms: ["채용", "공채", "신입", "인턴", "면접"], maxAgeDays: 120 },
];

export const INDUSTRY_SEARCH: SearchPlan = {
  hint: "industry",
  terms: ["업계", "산업", "시장"],
  recency: "7d",
  maxAgeDays: 14,
};

function quote(name: string): string {
  return `"${name}"`;
}

/** ("KB국민은행" OR "국민은행") (전략 OR 투자) when:7d */
export function buildSearchQuery(names: readonly string[], plan: SearchPlan): string {
  const subject = names.length > 1 ? `(${names.map(quote).join(" OR ")})` : quote(names[0] ?? "");
  const scope = plan.terms.length > 0 ? ` (${plan.terms.join(" OR ")})` : "";
  const recency = plan.recency ? ` when:${plan.recency}` : "";
  return `${subject}${scope}${recency}`;
}

export function googleNewsUrl(query: string): string {
  const url = new URL(ENDPOINT);
  url.searchParams.set("q", query);
  url.searchParams.set("hl", "ko");
  url.searchParams.set("gl", "KR");
  url.searchParams.set("ceid", "KR:ko");
  return url.toString();
}

export const GOOGLE_NEWS_HOST = "news.google.com";
