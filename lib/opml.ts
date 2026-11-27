import { escapeXml } from "./rss";

export interface OpmlFeed {
  title: string;
  xmlUrl: string;
  htmlUrl: string;
}

/** 여러 피드를 RSS 리더에 한 번에 가져올 때 쓰는 OPML 2.0 문서 */
export function buildOpml(title: string, feeds: readonly OpmlFeed[], createdAt: Date): string {
  const outlines = feeds.map(
    (feed) =>
      `      <outline type="rss" text="${escapeXml(feed.title)}" title="${escapeXml(feed.title)}" xmlUrl="${escapeXml(feed.xmlUrl)}" htmlUrl="${escapeXml(feed.htmlUrl)}"/>`,
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<opml version="2.0">',
    "  <head>",
    `    <title>${escapeXml(title)}</title>`,
    `    <dateCreated>${createdAt.toUTCString()}</dateCreated>`,
    "  </head>",
    "  <body>",
    `    <outline text="${escapeXml(title)}" title="${escapeXml(title)}">`,
    ...outlines,
    "    </outline>",
    "  </body>",
    "</opml>",
    "",
  ].join("\n");
}
