import { describe, expect, it } from "vitest";
import { CATEGORY_IDS } from "@/lib/categories";
import { canonicalUrl, collectItems, dedupeItems, planTasks } from "@/lib/collect";
import { createFixtureFetcher } from "@/lib/sources/fixtures";
import { FSC_PRESS_RSS } from "@/lib/sources/fsc";
import { SourceError, type TextFetcher } from "@/lib/sources/http";
import type { FeedItem, FeedQuery } from "@/lib/types";

const NOW = new Date("2026-11-27T05:00:00.000Z");

function query(overrides: Partial<FeedQuery> = {}): FeedQuery {
  return {
    companies: [
      { name: "가온은행", aliases: [] },
      { name: "누리증권", aliases: [] },
      { name: "한별항공", aliases: [] },
    ],
    industries: ["은행"],
    categories: [...CATEGORY_IDS],
    includeFsc: true,
    ...overrides,
  };
}

const fixtures = createFixtureFetcher(() => NOW);

describe("planTasks", () => {
  it("기업마다 다섯 가지 검색, 산업과 금융위원회를 하나씩 계획한다", () => {
    const tasks = planTasks(query());
    expect(tasks).toHaveLength(3 * 5 + 1 + 1);
    expect(tasks.filter((task) => task.origin === "fsc")).toHaveLength(1);
  });

  it("원하지 않는 종류의 검색은 건너뛰되 최근 동향 검색은 남긴다", () => {
    const tasks = planTasks(query({ categories: ["report"], industries: [], includeFsc: true }));
    expect(tasks.map((task) => task.hint)).toEqual(["issue", "report", "issue", "report", "issue", "report"]);
  });
});

describe("collectItems", () => {
  it("관련 글만 모아 최신순으로 정렬하고 같은 기사는 묶는다", async () => {
    const result = await collectItems(query(), { fetchText: fixtures, now: NOW });
    const titles = result.items.map((item) => item.title);

    expect(titles[0]).toBe("가온은행, 모바일 앱 첫 화면 개편… 자주 쓰는 메뉴를 앞으로");
    const dates = result.items.map((item) => Date.parse(item.publishedAt));
    expect([...dates].sort((a, b) => b - a)).toEqual(dates);

    const winter = result.items.filter((item) => item.title === "한별항공, 겨울 성수기 국제선 증편");
    expect(winter).toHaveLength(1);
    expect(winter[0]?.related).toBe(1);
    expect(winter[0]?.sourceName).toBe("가상일보");

    expect(result.items.some((item) => item.origin === "fsc")).toBe(true);
    expect(result.sources.every((source) => source.failures === 0)).toBe(true);
  });

  it("제목에서 ' - 언론사'를 떼고 관심 기업과 산업을 표시한다", async () => {
    const result = await collectItems(query(), { fetchText: fixtures, now: NOW });
    const report = result.items.find((item) => item.category === "report");
    expect(report?.title.endsWith("가상일보")).toBe(false);
    expect(report?.companies).toEqual(["누리증권"]);

    const industry = result.items.find((item) => item.title.startsWith("은행권"));
    expect(industry?.category).toBe("industry");
    expect(industry?.industries).toEqual(["은행"]);
  });

  it("고른 정보 종류만 남긴다", async () => {
    const result = await collectItems(query({ categories: ["values"] }), { fetchText: fixtures, now: NOW });
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.items.every((item) => item.category === "values")).toBe(true);
  });

  it("출처 하나가 실패해도 나머지 결과를 돌려주고 실패를 기록한다", async () => {
    const failingFsc: TextFetcher = async (url) => {
      if (url === FSC_PRESS_RSS) throw new SourceError("응답 시간이 초과되었습니다", "timeout");
      return fixtures(url);
    };
    const result = await collectItems(query(), { fetchText: failingFsc, now: NOW });
    expect(result.items.some((item) => item.origin === "fsc")).toBe(false);
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.sources.find((source) => source.id === "fsc")).toMatchObject({
      attempts: 1,
      failures: 1,
      message: "응답 시간이 초과되었습니다",
    });
  });

  it("시간 예산을 넘기면 남은 검색은 시작하지 않고 실패로 남긴다", async () => {
    let calls = 0;
    const counting: TextFetcher = async (url) => {
      calls += 1;
      return fixtures(url);
    };
    const result = await collectItems(query(), { fetchText: counting, now: NOW, timeBudgetMs: 0 });
    expect(calls).toBe(0);
    expect(result.items).toEqual([]);
    expect(result.sources.every((source) => source.failures === source.attempts)).toBe(true);
    expect(result.sources[0]?.message).toBe("시간이 모자라 이번 요청에서는 건너뛰었습니다");
  });

  it("오래된 글은 검색 종류별 기간을 넘으면 버린다", async () => {
    const later = new Date(NOW.getTime() + 30 * 86_400_000);
    const result = await collectItems(query(), { fetchText: createFixtureFetcher(() => NOW), now: later });
    expect(result.items.some((item) => item.category === "issue")).toBe(false);
    expect(result.items.some((item) => item.category === "values")).toBe(true);
  });
});

describe("dedupeItems", () => {
  const base: FeedItem = {
    id: "a",
    title: "같은 제목의 기사입니다",
    url: "https://example.com/a",
    sourceName: "A",
    sourceUrl: null,
    publishedAt: "2026-11-27T01:00:00.000Z",
    category: "issue",
    companies: ["가온은행"],
    industries: [],
    origin: "google-news",
    related: 0,
  };

  it("같은 주소는 합치고 더 구체적인 분류를 남긴다", () => {
    const merged = dedupeItems([base, { ...base, category: "direction", companies: ["누리증권"] }]);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.category).toBe("direction");
    expect(merged[0]?.companies).toEqual(["가온은행", "누리증권"]);
    expect(merged[0]?.related).toBe(0);
  });

  it("제목이 같은 다른 언론사 기사는 묶어서 수를 센다", () => {
    const merged = dedupeItems([
      base,
      { ...base, id: "b", url: "https://example.com/b", sourceName: "B", publishedAt: "2026-11-27T02:00:00.000Z" },
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.sourceName).toBe("B");
    expect(merged[0]?.related).toBe(1);
  });
});

describe("dedupeItems: 받아 쓴 기사 묶기", () => {
  const item = (id: string, title: string, hoursAgo: number, sourceName = `언론${id}`): FeedItem => ({
    id,
    title,
    url: `https://example.com/${id}`,
    sourceName,
    sourceUrl: null,
    publishedAt: new Date(NOW.getTime() - hoursAgo * 3_600_000).toISOString(),
    category: "direction",
    companies: ["가온은행"],
    industries: [],
    origin: "google-news",
    related: 0,
  });

  it("제목이 조금씩 다른 같은 소식은 하나로 묶고, 다른 소식은 남긴다", () => {
    const merged = dedupeItems(
      [
        item("a", "가온은행 자회사, 베트남 QR결제 진출…서비스 12개국 확대", 5),
        item("b", "가온은행 자회사, 베트남 QR결제 시작…12개국으로 확대", 3),
        item("c", "가온은행, 베트남 QR결제 서비스 오픈…12개국 확대", 1),
        item("d", "가온은행, 하반기 신입 행원 200명 채용", 2),
      ],
      ["가온은행"],
    );
    expect(merged).toHaveLength(2);
    const story = merged.find((entry) => entry.title.includes("QR결제"));
    expect(story?.id).toBe("c");
    expect(story?.related).toBe(2);
  });

  it("며칠 떨어진 같은 제목은 다른 소식으로 본다", () => {
    const merged = dedupeItems(
      [item("a", "가온은행 금융소식 모음", 1), item("b", "가온은행 금융소식 모음", 24 * 5)],
      ["가온은행"],
    );
    expect(merged).toHaveLength(2);
  });
});

describe("collectItems: 정보 종류별 기간", () => {
  it("가치관 검색에서 나왔어도 최근 동향으로 분류되면 7일이 지난 글은 뺀다", async () => {
    const old = new Date(NOW.getTime() - 20 * 86_400_000).toUTCString();
    const feed = `<rss version="2.0"><channel>
      <item><title>가온은행 본점 이전 - 예시경제</title><link>https://news.google.com/rss/articles/old</link><pubDate>${old}</pubDate><source url="https://example.com">예시경제</source></item>
      <item><title>가온은행 인재상 개편 - 예시경제</title><link>https://news.google.com/rss/articles/values</link><pubDate>${old}</pubDate><source url="https://example.com">예시경제</source></item>
    </channel></rss>`;
    const onlyValues: TextFetcher = async (url) =>
      url.includes(encodeURIComponent("인재상")) ? feed : `<rss version="2.0"><channel></channel></rss>`;
    const result = await collectItems(
      query({ companies: [{ name: "가온은행", aliases: [] }], industries: [], includeFsc: false }),
      { fetchText: onlyValues, now: NOW },
    );
    expect(result.items.map((entry) => entry.title)).toEqual(["가온은행 인재상 개편"]);
  });

  it("스포츠 경기 기사는 목록에 넣지 않는다", async () => {
    const recent = new Date(NOW.getTime() - 3_600_000).toUTCString();
    const feed = `<rss version="2.0"><channel>
      <item><title>여자농구 가온은행, 3연승 - 예시경제</title><link>https://news.google.com/rss/articles/s1</link><pubDate>${recent}</pubDate><source url="https://example.com">예시경제</source></item>
      <item><title>가온은행, 해외 결제망 확대 - 예시경제</title><link>https://news.google.com/rss/articles/s2</link><pubDate>${recent}</pubDate><source url="https://example.com">예시경제</source></item>
    </channel></rss>`;
    const result = await collectItems(
      query({ companies: [{ name: "가온은행", aliases: [] }], industries: [], includeFsc: false }),
      { fetchText: async () => feed, now: NOW },
    );
    expect(result.items.map((entry) => entry.title)).toEqual(["가온은행, 해외 결제망 확대"]);
  });
});

describe("canonicalUrl", () => {
  it("추적 파라미터와 해시를 지운다", () => {
    expect(canonicalUrl("https://news.google.com/rss/articles/x?oc=5&utm_source=a#top")).toBe(
      "https://news.google.com/rss/articles/x",
    );
  });
});
