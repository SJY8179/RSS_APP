import { createHash } from "node:crypto";
import type { CategoryId } from "./categories";
import { classify } from "./classify";
import { FSC_LABEL, FSC_MAX_AGE_DAYS, FSC_PRESS_RSS, FSC_SOURCE_NAME } from "./sources/fsc";
import { COMPANY_SEARCHES, INDUSTRY_SEARCH, buildSearchQuery, googleNewsUrl } from "./sources/google-news";
import { SourceError, type TextFetcher } from "./sources/http";
import { parseFeed, type RawEntry } from "./sources/parse";
import { isSportsNews, similarity, titleShingles } from "./noise";
import { includesAny, stripSourceSuffix, titleKey } from "./text";
import type { CollectResult, FeedItem, FeedQuery, Origin, SourceStatus } from "./types";

const DAY_MS = 86_400_000;
/** 출처 서버에 한꺼번에 보내는 요청 수. 늘리지 않는다. */
const CONCURRENCY = 4;
export const MAX_ITEMS = 200;
/** 제목이 이만큼 겹치면 같은 내용을 받아 쓴 기사로 본다. 실제 기사 제목으로 맞춘 값이다. */
const SIMILAR_TITLE = 0.35;
/** 같은 내용으로 묶는 보도 시각 차이 */
const SIMILAR_WINDOW_MS = 3 * DAY_MS;
/** 이보다 글자 묶음이 적은 짧은 제목은 우연히 겹치기 쉬워 완전히 같을 때만 묶는다. */
const MIN_SHINGLES = 4;

/** 외부 피드 하나를 읽는 작업 */
export interface Task {
  /** 화면에 출처 상태를 묶어 보여 줄 단위(기업, 산업, 금융위원회) */
  groupId: string;
  groupLabel: string;
  url: string;
  origin: Origin;
  hint: CategoryId;
  maxAgeDays: number;
  /** 제목에 이 중 하나가 있어야 관련 글로 본다. 비어 있으면 검사하지 않는다. */
  mustMention: readonly string[];
}

export function planTasks(query: FeedQuery): Task[] {
  const wanted = new Set<CategoryId>(query.categories);
  const tasks: Task[] = [];

  for (const company of query.companies) {
    const names = [company.name, ...company.aliases];
    for (const plan of COMPANY_SEARCHES) {
      // '최근 동향' 검색은 어느 종류로든 분류될 수 있으니 항상 돌린다.
      if (plan.hint !== "issue" && !wanted.has(plan.hint)) continue;
      tasks.push({
        groupId: `company:${company.name}`,
        groupLabel: company.name,
        url: googleNewsUrl(buildSearchQuery(names, plan)),
        origin: "google-news",
        hint: plan.hint,
        maxAgeDays: plan.maxAgeDays,
        mustMention: names,
      });
    }
  }

  if (wanted.has("industry")) {
    for (const industry of query.industries) {
      tasks.push({
        groupId: `industry:${industry}`,
        groupLabel: `${industry} 산업`,
        url: googleNewsUrl(buildSearchQuery([industry], INDUSTRY_SEARCH)),
        origin: "google-news",
        hint: INDUSTRY_SEARCH.hint,
        maxAgeDays: INDUSTRY_SEARCH.maxAgeDays,
        mustMention: [industry],
      });
    }
    if (query.includeFsc) {
      tasks.push({
        groupId: "fsc",
        groupLabel: FSC_LABEL,
        url: FSC_PRESS_RSS,
        origin: "fsc",
        hint: "industry",
        maxAgeDays: FSC_MAX_AGE_DAYS,
        mustMention: [],
      });
    }
  }

  return tasks;
}

function stableId(value: string): string {
  return createHash("sha1").update(value).digest("base64url").slice(0, 16);
}

/** 추적용 파라미터와 해시를 지워 같은 기사를 같은 주소로 맞춘다. */
export function canonicalUrl(raw: string): string {
  try {
    const url = new URL(raw);
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (key === "oc" || key.startsWith("utm_")) url.searchParams.delete(key);
    }
    return url.toString();
  } catch {
    return raw;
  }
}

function hostLabel(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return "출처 미상";
  }
}

function toItem(entry: RawEntry, task: Task, query: FeedQuery, now: Date): FeedItem | null {
  const title =
    task.origin === "google-news" ? stripSourceSuffix(entry.title, entry.sourceName) : entry.title;
  if (task.mustMention.length > 0 && !includesAny(title, task.mustMention)) return null;
  if (task.origin === "google-news" && isSportsNews(title, entry.sourceName)) return null;

  const published = entry.publishedAt ?? now;
  const age = now.getTime() - published.getTime();
  if (age > task.maxAgeDays * DAY_MS || age < -DAY_MS) return null;

  // 종류가 정해진 뒤에는 그 종류의 기간을 따른다. 예: 가치관 검색에서 나왔어도 최근 동향이면 7일까지만 둔다.
  const category = classify(title, task.hint);
  if (age > maxAgeFor(category, task) * DAY_MS) return null;

  const url = canonicalUrl(entry.link);
  const isFsc = task.origin === "fsc";
  return {
    id: stableId(url),
    title,
    url,
    sourceName: entry.sourceName ?? (isFsc ? FSC_SOURCE_NAME : hostLabel(entry.link)),
    sourceUrl: entry.sourceUrl ?? (isFsc ? "https://www.fsc.go.kr" : null),
    publishedAt: published.toISOString(),
    category,
    companies: query.companies
      .filter((company) => includesAny(title, [company.name, ...company.aliases]))
      .map((company) => company.name),
    industries: query.industries.filter((industry) => includesAny(title, [industry])),
    origin: task.origin,
    related: 0,
  };
}

/** 정보 종류별로 목록에 남기는 기간(일) */
function maxAgeFor(category: CategoryId, task: Task): number {
  if (category === "industry") return task.hint === "industry" ? task.maxAgeDays : INDUSTRY_SEARCH.maxAgeDays;
  return COMPANY_SEARCHES.find((plan) => plan.hint === category)?.maxAgeDays ?? task.maxAgeDays;
}

/** 두 분류가 다르면 더 구체적인 쪽(최근 동향이 아닌 쪽)을 고른다. */
function preferCategory(a: CategoryId, b: CategoryId): CategoryId {
  return a === "issue" ? b : a;
}

function union(a: readonly string[], b: readonly string[]): string[] {
  return [...new Set([...a, ...b])];
}

/** 같은 주소를 여러 검색에서 찾은 경우 */
function mergeSameArticle(a: FeedItem, b: FeedItem): FeedItem {
  return {
    ...a,
    category: preferCategory(a.category, b.category),
    companies: union(a.companies, b.companies),
    industries: union(a.industries, b.industries),
  };
}

/** 같은 내용을 여러 언론사가 실은 경우. 가장 최근 기사를 대표로 남긴다. */
function mergeSyndicated(a: FeedItem, b: FeedItem): FeedItem {
  const [primary, secondary] = Date.parse(b.publishedAt) > Date.parse(a.publishedAt) ? [b, a] : [a, b];
  return {
    ...primary,
    category: preferCategory(primary.category, secondary.category),
    companies: union(primary.companies, secondary.companies),
    industries: union(primary.industries, secondary.industries),
    related: primary.related + secondary.related + 1,
  };
}

interface ClusterMember {
  key: string;
  shingles: Set<string>;
  time: number;
}

function isSameStory(member: ClusterMember, candidate: ClusterMember): boolean {
  if (Math.abs(member.time - candidate.time) > SIMILAR_WINDOW_MS) return false;
  if (member.key.length >= 6 && member.key === candidate.key) return true;
  if (member.shingles.size < MIN_SHINGLES || candidate.shingles.size < MIN_SHINGLES) return false;
  return similarity(member.shingles, candidate.shingles) >= SIMILAR_TITLE;
}

/**
 * 같은 주소는 하나로 합치고, 같은 보도자료를 받아 쓴 기사처럼 제목이 거의 같은 글은 묶는다.
 * 묶인 글은 가장 최근 기사 하나를 대표로 남기고 나머지는 related로 센다.
 * @param names 제목 비교에서 뺄 관심 대상 이름. 모든 글에 들어 있어 비슷해 보이게 만들기 때문이다.
 */
export function dedupeItems(items: readonly FeedItem[], names: readonly string[] = []): FeedItem[] {
  const byUrl = new Map<string, FeedItem>();
  for (const item of items) {
    const existing = byUrl.get(item.url);
    byUrl.set(item.url, existing ? mergeSameArticle(existing, item) : item);
  }

  const newestFirst = [...byUrl.values()].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const clusters: { item: FeedItem; members: ClusterMember[] }[] = [];
  for (const item of newestFirst) {
    const candidate: ClusterMember = {
      key: titleKey(item.title),
      shingles: titleShingles(item.title, names),
      time: Date.parse(item.publishedAt),
    };
    const cluster = clusters.find((entry) => entry.members.some((member) => isSameStory(member, candidate)));
    if (cluster) {
      cluster.item = mergeSyndicated(cluster.item, item);
      cluster.members.push(candidate);
    } else {
      clusters.push({ item, members: [candidate] });
    }
  }
  return clusters.map((cluster) => cluster.item);
}

function describeError(reason: unknown): string {
  if (reason instanceof SourceError) return reason.message;
  return "알 수 없는 오류로 읽지 못했습니다";
}

/** 한 요청에서 새 검색을 시작할 수 있는 시간. 함수 제한 시간(30초) 안에 응답을 돌려주기 위한 여유를 둔다. */
export const TIME_BUDGET_MS = 18_000;

async function runLimited<T, R>(
  inputs: readonly T[],
  limit: number,
  worker: (input: T) => Promise<R>,
  canStart: () => boolean,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(inputs.length);
  let cursor = 0;
  async function lane(): Promise<void> {
    while (cursor < inputs.length) {
      const index = cursor;
      cursor += 1;
      if (!canStart()) {
        results[index] = {
          status: "rejected",
          reason: new SourceError("시간이 모자라 이번 요청에서는 건너뛰었습니다", "timeout"),
        };
        continue;
      }
      try {
        results[index] = { status: "fulfilled", value: await worker(inputs[index] as T) };
      } catch (reason) {
        results[index] = { status: "rejected", reason };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, inputs.length) }, lane));
  return results;
}

export interface CollectOptions {
  fetchText: TextFetcher;
  now?: Date;
  maxItems?: number;
  /** 새 검색을 시작할 수 있는 시간(ms). 넘으면 남은 검색은 실패로 기록한다. */
  timeBudgetMs?: number;
}

/**
 * 관심 목록에 맞는 글을 모은다. 출처 하나가 실패해도 나머지 결과는 돌려주고,
 * 실패한 출처는 sources에 남긴다.
 */
export async function collectItems(query: FeedQuery, options: CollectOptions): Promise<CollectResult> {
  const now = options.now ?? new Date();
  const tasks = planTasks(query);
  const startedAt = Date.now();
  const budget = options.timeBudgetMs ?? TIME_BUDGET_MS;
  const settled = await runLimited(
    tasks,
    CONCURRENCY,
    async (task) => parseFeed(await options.fetchText(task.url)),
    () => Date.now() - startedAt < budget,
  );

  const statuses = new Map<string, SourceStatus>();
  const collected: FeedItem[] = [];

  tasks.forEach((task, index) => {
    const status = statuses.get(task.groupId) ?? {
      id: task.groupId,
      label: task.groupLabel,
      attempts: 0,
      failures: 0,
    };
    status.attempts += 1;
    statuses.set(task.groupId, status);

    const result = settled[index];
    if (!result || result.status === "rejected") {
      status.failures += 1;
      status.message = describeError(result?.reason);
      return;
    }
    for (const entry of result.value) {
      const item = toItem(entry, task, query, now);
      if (item) collected.push(item);
    }
  });

  const wanted = new Set<CategoryId>(query.categories);
  const names = [...query.companies.flatMap((company) => [company.name, ...company.aliases]), ...query.industries];
  const items = dedupeItems(
    collected.filter((item) => wanted.has(item.category)),
    names,
  )
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt) || a.title.localeCompare(b.title, "ko"))
    .slice(0, options.maxItems ?? MAX_ITEMS);

  return {
    items,
    sources: [...statuses.values()],
    generatedAt: now.toISOString(),
  };
}
