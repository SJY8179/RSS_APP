import { describe, expect, it } from "vitest";
import { buildFscFixture, buildGoogleNewsFixture } from "@/lib/sources/fixtures";
import { decodeBody, SourceError } from "@/lib/sources/http";
import { parseDate, parseFeed } from "@/lib/sources/parse";

const NOW = new Date("2026-11-27T05:00:00.000Z");

describe("parseDate", () => {
  it("RFC 822와 ISO 8601을 읽는다", () => {
    expect(parseDate("Fri, 27 Nov 2026 03:00:00 GMT")?.toISOString()).toBe("2026-11-27T03:00:00.000Z");
    expect(parseDate("2026-11-27T12:00:00+09:00")?.toISOString()).toBe("2026-11-27T03:00:00.000Z");
  });

  it("시간대가 없는 날짜는 한국 시간으로 본다", () => {
    expect(parseDate("2026-11-27 12:00:00")?.toISOString()).toBe("2026-11-27T03:00:00.000Z");
    expect(parseDate("2026.11.27")?.toISOString()).toBe("2026-11-26T15:00:00.000Z");
  });

  it("읽을 수 없으면 null", () => {
    expect(parseDate("")).toBeNull();
    expect(parseDate("어제")).toBeNull();
  });
});

describe("parseFeed", () => {
  it("Google 뉴스 RSS 항목에서 제목, 링크, 출처, 날짜를 꺼낸다", () => {
    const entries = parseFeed(buildGoogleNewsFixture('"누리증권" (실적 OR 전망 OR 목표주가 OR 리포트)', NOW));
    expect(entries).toHaveLength(1);
    const [entry] = entries;
    expect(entry?.title).toBe("누리증권 3분기 영업이익 18% 늘어… 해외주식 수수료 효과 - 가상일보");
    expect(entry?.sourceName).toBe("가상일보");
    expect(entry?.sourceUrl).toMatch(/^https:\/\/example\.com\//);
    expect(entry?.link).toMatch(/^https:\/\/news\.google\.com\/rss\/articles\//);
    expect(entry?.publishedAt?.toISOString()).toBe("2026-11-27T00:00:00.000Z");
  });

  it("따옴표 같은 엔터티를 풀어서 읽는다", () => {
    const [entry] = parseFeed(buildGoogleNewsFixture('"가온은행" (인재상 OR 조직문화)', NOW));
    expect(entry?.title).toContain('"고객의 시간을 아끼는 은행"');
  });

  it("시간대 없는 날짜를 쓰는 금융위원회 형식을 읽는다", () => {
    const entries = parseFeed(buildFscFixture(NOW));
    expect(entries.map((entry) => entry.publishedAt?.toISOString())).toEqual([
      "2026-11-26T03:00:00.000Z",
      "2026-11-24T02:00:00.000Z",
    ]);
  });

  it("Atom 피드도 읽는다", () => {
    const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><entry><title>제목</title><link rel="alternate" href="https://example.com/a"/><id>a</id><updated>2026-11-27T00:00:00Z</updated></entry></feed>`;
    expect(parseFeed(atom)).toEqual([
      {
        title: "제목",
        link: "https://example.com/a",
        guid: "a",
        publishedAt: new Date("2026-11-27T00:00:00Z"),
        sourceName: null,
        sourceUrl: null,
      },
    ]);
  });

  it("링크가 http(s)가 아니거나 제목이 없는 항목은 버린다", () => {
    const xml = `<rss version="2.0"><channel><item><title>a</title><link>javascript:alert(1)</link></item><item><link>https://example.com</link></item></channel></rss>`;
    expect(parseFeed(xml)).toEqual([]);
  });

  it("DOCTYPE 엔터티 선언은 무시한다", () => {
    const xml = `<?xml version="1.0"?><!DOCTYPE rss [<!ENTITY x "확장">]><rss version="2.0"><channel><item><title>안전</title><link>https://example.com/b</link></item></channel></rss>`;
    expect(parseFeed(xml).map((entry) => entry.title)).toEqual(["안전"]);
  });

  it("피드가 아니면 SourceError를 던진다", () => {
    expect(() => parseFeed("<html><body>점검 중</body></html>")).toThrow(SourceError);
  });
});

describe("decodeBody", () => {
  it("선언된 EUC-KR 문자셋으로 읽는다", () => {
    const bytes = new Uint8Array([0xb1, 0xdd, 0xc0, 0xb6]); // "금융"
    expect(decodeBody(bytes, "text/xml; charset=EUC-KR")).toBe("금융");
  });

  it("헤더가 없으면 XML 선언의 encoding을 따른다", () => {
    const prolog = new TextEncoder().encode('<?xml version="1.0" encoding="euc-kr"?>');
    const bytes = new Uint8Array([...prolog, 0xb1, 0xdd, 0xc0, 0xb6]);
    expect(decodeBody(bytes, null)).toBe('<?xml version="1.0" encoding="euc-kr"?>금융');
  });
});
