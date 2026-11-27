import { CATEGORY_IDS, isCategoryId, type CategoryId } from "./categories";
import type { Company, FeedQuery } from "./types";

export const LIMITS = {
  companies: 10,
  namesPerCompany: 3,
  industries: 5,
  nameLength: 30,
} as const;

/**
 * 검색어로 들어갈 이름을 정리한다.
 * 따옴표, 콜론(site: 같은 검색 연산자), 구분자로 쓰는 쉼표·세로줄·슬래시는 지운다.
 * 정리 후 비었거나 너무 길면 null.
 */
export function sanitizeName(raw: string): string | null {
  const cleaned = raw
    .normalize("NFC")
    .replace(/["“”'‘’`:|,/\\<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^-+/, "")
    .trim();
  if (!cleaned || cleaned.length > LIMITS.nameLength) return null;
  if (!/[\p{L}\p{N}]/u.test(cleaned)) return null;
  return cleaned;
}

function uniqueNames(names: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const name of names) {
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(name);
  }
  return result;
}

/** "KB국민은행 / 국민은행"처럼 입력한 문자열을 기업으로 바꾼다. */
export function parseCompanyInput(input: string, separator: RegExp = /[/|]/): Company | null {
  const names = uniqueNames(
    input
      .split(separator)
      .map(sanitizeName)
      .filter((name): name is string => name !== null),
  ).slice(0, LIMITS.namesPerCompany);
  const [name, ...aliases] = names;
  return name ? { name, aliases } : null;
}

function splitList(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

export function normalizeCompanies(companies: readonly Company[]): Company[] {
  const seen = new Set<string>();
  const result: Company[] = [];
  for (const company of companies) {
    const parsed = parseCompanyInput([company.name, ...company.aliases].join("|"), /\|/);
    if (!parsed) continue;
    const key = parsed.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(parsed);
    if (result.length >= LIMITS.companies) break;
  }
  return result;
}

export function normalizeIndustries(industries: readonly string[]): string[] {
  return uniqueNames(
    industries.map(sanitizeName).filter((name): name is string => name !== null),
  ).slice(0, LIMITS.industries);
}

export function normalizeCategories(categories: readonly string[]): CategoryId[] {
  const picked = new Set(categories.filter(isCategoryId));
  const ordered = CATEGORY_IDS.filter((id) => picked.has(id));
  return ordered.length > 0 ? ordered : [...CATEGORY_IDS];
}

/**
 * URL 쿼리 → FeedQuery.
 * c=KB국민은행|국민은행,하나은행  i=은행,항공  cat=report,values  fsc=1
 * 형식이 틀린 값은 버리고, 개수 제한을 넘는 값은 잘라 낸다.
 */
export function parseFeedQuery(params: URLSearchParams): FeedQuery {
  const companies = normalizeCompanies(
    splitList(params.get("c")).map((token) => {
      const [name = "", ...aliases] = token.split("|");
      return { name, aliases };
    }),
  );
  return {
    companies,
    industries: normalizeIndustries(splitList(params.get("i"))),
    categories: normalizeCategories(splitList(params.get("cat"))),
    includeFsc: params.get("fsc") === "1",
  };
}

/** FeedQuery → URL 쿼리. parseFeedQuery와 짝을 이룬다. */
export function toSearchParams(query: FeedQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.companies.length > 0) {
    params.set(
      "c",
      query.companies.map((company) => [company.name, ...company.aliases].join("|")).join(","),
    );
  }
  if (query.industries.length > 0) params.set("i", query.industries.join(","));
  const categories = normalizeCategories(query.categories);
  if (categories.length < CATEGORY_IDS.length) params.set("cat", categories.join(","));
  if (query.includeFsc) params.set("fsc", "1");
  return params;
}

export function isEmptyQuery(query: FeedQuery): boolean {
  return query.companies.length === 0 && query.industries.length === 0 && !query.includeFsc;
}
