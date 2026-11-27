import { XMLParser } from "fast-xml-parser";
import { cleanText, isHttpUrl } from "../text";
import { SourceError } from "./http";

/** 출처와 상관없이 같은 모양으로 맞춘 피드 항목 */
export interface RawEntry {
  title: string;
  link: string;
  guid: string | null;
  publishedAt: Date | null;
  sourceName: string | null;
  sourceUrl: string | null;
}

type Node = Record<string, unknown>;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
  processEntities: true,
  htmlEntities: true,
  isArray: (name) => name === "item" || name === "entry",
});

function isNode(value: unknown): value is Node {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function child(node: unknown, key: string): unknown {
  return isNode(node) ? node[key] : undefined;
}

function toArray(value: unknown): unknown[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function textOf(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return cleanText(value);
  if (Array.isArray(value)) return textOf(value[0]);
  if (isNode(value)) return textOf(value["#text"]);
  return "";
}

function attrOf(value: unknown, name: string): string | null {
  const raw = child(value, `@_${name}`);
  return typeof raw === "string" && raw.trim() ? raw.trim() : null;
}

const KST_LOCAL_DATE =
  /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/;

/**
 * RFC 822, ISO 8601을 읽고, 시간대가 없는 "2026-11-27 14:30" 꼴은 한국 시간으로 본다.
 */
export function parseDate(value: string): Date | null {
  const text = value.trim();
  if (!text) return null;
  const local = text.match(KST_LOCAL_DATE);
  if (local) {
    const [, year, month, day, hour = "0", minute = "0", second = "0"] = local;
    const date = new Date(
      Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour) - 9, Number(minute), Number(second)),
    );
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const parsed = Date.parse(text);
  return Number.isNaN(parsed) ? null : new Date(parsed);
}

function fromRssItem(item: unknown): RawEntry | null {
  const title = textOf(child(item, "title"));
  const guidNode = child(item, "guid");
  const guid = textOf(guidNode) || null;
  let link = textOf(child(item, "link"));
  if (!isHttpUrl(link) && guid && isHttpUrl(guid)) link = guid;
  if (!title || !isHttpUrl(link)) return null;

  const source = child(item, "source");
  const date = textOf(child(item, "pubDate")) || textOf(child(item, "dc:date"));
  return {
    title,
    link,
    guid,
    publishedAt: parseDate(date),
    sourceName: textOf(source) || null,
    sourceUrl: attrOf(source, "url"),
  };
}

function atomLink(entry: unknown): string {
  for (const link of toArray(child(entry, "link"))) {
    const rel = attrOf(link, "rel");
    const href = attrOf(link, "href");
    if (href && (!rel || rel === "alternate")) return href;
  }
  return "";
}

function fromAtomEntry(entry: unknown): RawEntry | null {
  const title = textOf(child(entry, "title"));
  const link = atomLink(entry);
  if (!title || !isHttpUrl(link)) return null;
  const date = textOf(child(entry, "published")) || textOf(child(entry, "updated"));
  return {
    title,
    link,
    guid: textOf(child(entry, "id")) || null,
    publishedAt: parseDate(date),
    sourceName: null,
    sourceUrl: null,
  };
}

function isEntry(entry: RawEntry | null): entry is RawEntry {
  return entry !== null;
}

/** RSS 2.0, RSS 1.0(RDF), Atom을 읽는다. 다른 형식이면 SourceError. */
export function parseFeed(xml: string): RawEntry[] {
  // 엔터티 확장 공격을 막기 위해 DOCTYPE 선언은 읽기 전에 지운다.
  const safeXml = xml.replace(/<!DOCTYPE[^>[]*(\[[\s\S]*?\])?\s*>/gi, "");
  let doc: unknown;
  try {
    doc = parser.parse(safeXml);
  } catch {
    throw new SourceError("피드 형식을 읽지 못했습니다", "parse");
  }

  const rss = child(doc, "rss");
  if (rss !== undefined) {
    return toArray(child(child(rss, "channel"), "item")).map(fromRssItem).filter(isEntry);
  }
  const rdf = child(doc, "rdf:RDF");
  if (rdf !== undefined) {
    return toArray(child(rdf, "item")).map(fromRssItem).filter(isEntry);
  }
  const feed = child(doc, "feed");
  if (feed !== undefined) {
    return toArray(child(feed, "entry")).map(fromAtomEntry).filter(isEntry);
  }
  throw new SourceError("RSS나 Atom 형식이 아닙니다", "parse");
}
