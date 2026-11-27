import { CATEGORIES } from "./categories";
import type { FeedItem } from "./types";

// XML 1.0에서 쓸 수 없는 제어 문자
const INVALID_XML_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g;

export function escapeXml(value: string): string {
  return value
    .replace(INVALID_XML_CHARS, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export interface RssChannel {
  title: string;
  description: string;
  /** 사람이 여는 웹 화면 주소 */
  siteUrl: string;
  /** 이 피드 자신의 주소 */
  selfUrl: string;
  generatedAt: Date;
  items: readonly FeedItem[];
}

function describe(item: FeedItem): string {
  return item.related > 0
    ? `${item.sourceName} 등 ${item.related + 1}곳에서 보도`
    : `${item.sourceName} 보도`;
}

function renderItem(item: FeedItem): string {
  const label = CATEGORIES[item.category].label;
  const categories = [label, ...item.companies, ...item.industries];
  const lines = [
    "    <item>",
    `      <title>${escapeXml(`[${label}] ${item.title}`)}</title>`,
    `      <link>${escapeXml(item.url)}</link>`,
    `      <guid isPermaLink="false">${escapeXml(item.id)}</guid>`,
    `      <pubDate>${new Date(item.publishedAt).toUTCString()}</pubDate>`,
    ...categories.map((category) => `      <category>${escapeXml(category)}</category>`),
    `      <description>${escapeXml(describe(item))}</description>`,
  ];
  if (item.sourceUrl) {
    lines.push(`      <source url="${escapeXml(item.sourceUrl)}">${escapeXml(item.sourceName)}</source>`);
  }
  lines.push("    </item>");
  return lines.join("\n");
}

/** RSS 2.0 문서를 만든다. 제목·출처·링크만 담고 기사 본문은 넣지 않는다. */
export function buildRss(channel: RssChannel): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(channel.title)}</title>`,
    `    <link>${escapeXml(channel.siteUrl)}</link>`,
    `    <description>${escapeXml(channel.description)}</description>`,
    "    <language>ko</language>",
    `    <lastBuildDate>${channel.generatedAt.toUTCString()}</lastBuildDate>`,
    "    <ttl>30</ttl>",
    `    <atom:link href="${escapeXml(channel.selfUrl)}" rel="self" type="application/rss+xml"/>`,
    ...channel.items.map(renderItem),
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
