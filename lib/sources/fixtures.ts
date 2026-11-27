import type { CategoryId } from "../categories";
import { FSC_PRESS_RSS } from "./fsc";
import type { TextFetcher } from "./http";

/**
 * 개발·테스트용 예시 피드. 외부 출처에 접속하지 않고 화면과 로직을 확인할 때 쓴다.
 * 기업과 언론사 이름은 모두 지어낸 것이고, 금융위원회 예시는 제목 앞에 [예시]를 붙였다.
 */
interface FixtureItem {
  subject: string;
  hint: CategoryId;
  title: string;
  source: string;
  hoursAgo: number;
}

export const FIXTURE_COMPANIES = ["가온은행", "누리증권", "한별항공"] as const;

const NEWS_ITEMS: readonly FixtureItem[] = [
  { subject: "가온은행", hint: "issue", title: "가온은행, 모바일 앱 첫 화면 개편… 자주 쓰는 메뉴를 앞으로", source: "예시경제", hoursAgo: 2 },
  { subject: "가온은행", hint: "direction", title: "가온은행, 동남아 디지털 은행 진출 검토", source: "가상일보", hoursAgo: 20 },
  { subject: "가온은행", hint: "values", title: "가온은행장 신년사 \"고객의 시간을 아끼는 은행\"", source: "샘플뉴스", hoursAgo: 24 * 40 },
  { subject: "가온은행", hint: "hiring", title: "가온은행, 하반기 IT 부문 신입 공채… 코딩 테스트 신설", source: "예시경제", hoursAgo: 30 },
  { subject: "누리증권", hint: "report", title: "누리증권 3분기 영업이익 18% 늘어… 해외주식 수수료 효과", source: "가상일보", hoursAgo: 5 },
  { subject: "누리증권", hint: "issue", title: "누리증권 MTS 접속 40분 지연… 보상 기준 공지", source: "샘플뉴스", hoursAgo: 9 },
  { subject: "누리증권", hint: "direction", title: "누리증권, 토큰증권 플랫폼 구축 MOU", source: "예시경제", hoursAgo: 52 },
  { subject: "한별항공", hint: "issue", title: "한별항공, 겨울 성수기 국제선 증편", source: "가상일보", hoursAgo: 3 },
  { subject: "한별항공", hint: "issue", title: "한별항공, 겨울 성수기 국제선 증편", source: "예시경제", hoursAgo: 4 },
  { subject: "한별항공", hint: "values", title: "한별항공 인재상 개편… '안전을 먼저 묻는 사람'", source: "샘플뉴스", hoursAgo: 24 * 12 },
  { subject: "한별항공", hint: "hiring", title: "한별항공 정비 직군 인턴 면접 일정 공개", source: "예시경제", hoursAgo: 70 },
  { subject: "은행", hint: "industry", title: "은행권, 비대면 대출 갈아타기 한도 상향 검토", source: "가상일보", hoursAgo: 6 },
];

const FSC_ITEMS = [
  { title: "[예시] 금융권 정보보호 상시 점검 체계 마련", hoursAgo: 26 },
  { title: "[예시] 은행 앱 이용자 보호 기준 개정안 입법예고", hoursAgo: 75 },
] as const;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function detectHint(query: string): CategoryId {
  if (query.includes("인재상")) return "values";
  if (query.includes("채용")) return "hiring";
  if (query.includes("목표주가")) return "report";
  if (query.includes("신사업")) return "direction";
  if (query.includes("업계")) return "industry";
  return "issue";
}

/** Google 뉴스 검색 RSS와 같은 모양의 예시 피드 */
export function buildGoogleNewsFixture(query: string, now: Date): string {
  const hint = detectHint(query);
  const items = NEWS_ITEMS.filter(
    (item) => item.hint === hint && query.includes(`"${item.subject}"`),
  ).map((item, index) => {
    const published = new Date(now.getTime() - item.hoursAgo * 3_600_000).toUTCString();
    const link = `https://news.google.com/rss/articles/example-${encodeURIComponent(item.subject)}-${hint}-${index}?oc=5`;
    return [
      "<item>",
      `<title>${escapeXml(`${item.title} - ${item.source}`)}</title>`,
      `<link>${link}</link>`,
      `<guid isPermaLink="false">example-${index}</guid>`,
      `<pubDate>${published}</pubDate>`,
      `<description>&lt;a href="${link}"&gt;${escapeXml(item.title)}&lt;/a&gt;</description>`,
      `<source url="https://example.com/${encodeURIComponent(item.source)}">${escapeXml(item.source)}</source>`,
      "</item>",
    ].join("");
  });
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><rss version="2.0"><channel><title>${escapeXml(query)} - Google 뉴스</title><link>https://news.google.com</link>${items.join("")}</channel></rss>`;
}

function kstLocal(date: Date): string {
  const shifted = new Date(date.getTime() + 9 * 3_600_000);
  return shifted.toISOString().slice(0, 19).replace("T", " ");
}

/** 금융위원회 RSS와 같은 모양의 예시 피드. 날짜는 시간대 없는 한국 시간으로 적는다. */
export function buildFscFixture(now: Date): string {
  const items = FSC_ITEMS.map((item, index) => {
    const published = kstLocal(new Date(now.getTime() - item.hoursAgo * 3_600_000));
    return `<item><title>${escapeXml(item.title)}</title><link>https://www.fsc.go.kr/no010101?example=${index + 1}</link><description>예시 보도자료</description><pubDate>${published}</pubDate></item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>금융위원회 보도자료</title><link>https://www.fsc.go.kr</link>${items.join("")}</channel></rss>`;
}

export function createFixtureFetcher(now: () => Date = () => new Date()): TextFetcher {
  return async (url) => {
    if (url === FSC_PRESS_RSS) return buildFscFixture(now());
    const query = new URL(url).searchParams.get("q") ?? "";
    return buildGoogleNewsFixture(query, now());
  };
}
