import { XMLParser } from "fast-xml-parser";
import { describe, expect, it } from "vitest";
import { feedPath, feedTitle } from "@/lib/feed-url";
import { buildOpml } from "@/lib/opml";
import { buildRss, escapeXml } from "@/lib/rss";
import type { FeedItem, FeedQuery } from "@/lib/types";

const item: FeedItem = {
  id: "abc123",
  title: 'R&D 투자 <확대> "속도"',
  url: "https://example.com/a?x=1&y=2",
  sourceName: "예시경제",
  sourceUrl: "https://example.com",
  publishedAt: "2026-11-27T03:00:00.000Z",
  category: "direction",
  companies: ["가온은행"],
  industries: ["은행"],
  origin: "google-news",
  related: 2,
};

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });

describe("escapeXml", () => {
  it("특수 문자를 바꾸고 XML에 쓸 수 없는 제어 문자는 지운다", () => {
    expect(escapeXml(`a&b<c>"d"'e'\u0001`)).toBe("a&amp;b&lt;c&gt;&quot;d&quot;&apos;e&apos;");
  });
});

describe("buildRss", () => {
  const xml = buildRss({
    title: "관심기업 피드: 가온은행",
    description: "설명",
    siteUrl: "https://rss-app.example/",
    selfUrl: "https://rss-app.example/feed.xml?c=가온은행",
    generatedAt: new Date("2026-11-27T05:00:00.000Z"),
    items: [item],
  });
  const doc = parser.parse(xml);
  const channel = doc.rss.channel;

  it("RSS 2.0 채널 정보를 담는다", () => {
    expect(doc.rss["@_version"]).toBe("2.0");
    expect(channel.title).toBe("관심기업 피드: 가온은행");
    expect(channel.language).toBe("ko");
    expect(channel["atom:link"]["@_rel"]).toBe("self");
  });

  it("항목 제목에 정보 종류를 붙이고 특수 문자가 깨지지 않는다", () => {
    expect(channel.item.title).toBe('[사업 방향] R&D 투자 <확대> "속도"');
    expect(channel.item.link).toBe("https://example.com/a?x=1&y=2");
    expect(channel.item.guid["#text"]).toBe("abc123");
    expect(channel.item.guid["@_isPermaLink"]).toBe("false");
    expect(channel.item.pubDate).toBe("Fri, 27 Nov 2026 03:00:00 GMT");
    expect(channel.item.category).toEqual(["사업 방향", "가온은행", "은행"]);
    expect(channel.item.description).toBe("예시경제 등 3곳에서 보도");
    expect(channel.item.source["#text"]).toBe("예시경제");
  });
});

describe("feedTitle / feedPath", () => {
  const query: FeedQuery = {
    companies: [
      { name: "가온은행", aliases: [] },
      { name: "누리증권", aliases: [] },
      { name: "한별항공", aliases: [] },
    ],
    industries: [],
    categories: ["report"],
    includeFsc: false,
  };

  it("기업이 많으면 두 곳만 적고 나머지는 수로 줄인다", () => {
    expect(feedTitle(query)).toBe("관심기업 피드: 가온은행, 누리증권 외 1곳 (리포트)");
  });

  it("피드 주소에 쿼리를 담는다", () => {
    const path = feedPath(query);
    expect(path.startsWith("/feed.xml?")).toBe(true);
    expect(new URLSearchParams(path.split("?")[1]).get("c")).toBe("가온은행,누리증권,한별항공");
  });
});

describe("buildOpml", () => {
  it("피드마다 outline을 만든다", () => {
    const opml = buildOpml(
      "관심기업 피드",
      [{ title: "가온은행", xmlUrl: "https://x.example/feed.xml?c=가온은행&cat=report", htmlUrl: "https://x.example/" }],
      new Date("2026-11-27T05:00:00.000Z"),
    );
    const doc = parser.parse(opml);
    const outline = doc.opml.body.outline.outline;
    expect(outline["@_type"]).toBe("rss");
    expect(outline["@_xmlUrl"]).toBe("https://x.example/feed.xml?c=가온은행&cat=report");
  });
});
