"use client";

import { ChevronDown, CircleAlert, LoaderCircle, RotateCw } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { CategoryTabs, type CategoryFilter } from "@/components/category-tabs";
import { ItemRow, ROW_GRID } from "@/components/item-row";
import { Onboarding } from "@/components/onboarding";
import { Button } from "@/components/ui/button";
import { useNow } from "@/hooks/use-browser";
import { hasSubjects, type Settings } from "@/hooks/use-settings";
import { CATEGORIES, CATEGORY_IDS, type CategoryId } from "@/lib/categories";
import { clockTime, dayLabel, kstDayKey, longDay } from "@/lib/date";
import type { Company, FeedItem, ItemsResponse, SourceStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const SHEET = "rounded-[10px] border border-line bg-panel";

interface Subject {
  key: string;
  label: string;
  matches: (item: FeedItem) => boolean;
}

function subjectsOf(settings: Settings): Subject[] {
  const subjects: Subject[] = settings.companies.map((company) => ({
    key: `company:${company.name}`,
    label: company.name,
    matches: (item) => item.companies.includes(company.name),
  }));
  for (const industry of settings.industries) {
    subjects.push({
      key: `industry:${industry}`,
      label: `${industry} 산업`,
      matches: (item) => item.industries.includes(industry),
    });
  }
  if (settings.includeFsc) {
    subjects.push({ key: "fsc", label: "금융위원회 보도자료", matches: (item) => item.origin === "fsc" });
  }
  return subjects;
}

/** 새 응답이 오기 전이라도 목록에서 뺀 대상의 소식은 바로 감춘다. */
function watchedItems(items: readonly FeedItem[], settings: Settings): FeedItem[] {
  const companies = new Set(settings.companies.map((company) => company.name));
  const industries = new Set(settings.industries);
  return items.filter((item) =>
    item.origin === "fsc"
      ? settings.includeFsc
      : item.companies.some((name) => companies.has(name)) || item.industries.some((name) => industries.has(name)),
  );
}

function countByCategory(items: readonly FeedItem[]): Record<CategoryId, number> {
  const counts = Object.fromEntries(CATEGORY_IDS.map((id) => [id, 0])) as Record<CategoryId, number>;
  for (const item of items) counts[item.category] += 1;
  return counts;
}

interface DayGroup {
  key: string;
  items: FeedItem[];
}

/** 최신순으로 정렬된 목록을 한국 시간 날짜별로 묶는다. */
function groupByDay(items: readonly FeedItem[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const item of items) {
    const key = kstDayKey(new Date(item.publishedAt));
    const last = groups.at(-1);
    if (last && last.key === key) last.items.push(item);
    else groups.push({ key, items: [item] });
  }
  return groups;
}

interface FeedSectionProps {
  settings: Settings;
  data: ItemsResponse | null;
  error: string | null;
  loading: boolean;
  onRetry: () => void;
  onAddCompanies: (companies: readonly Company[]) => void;
  className?: string;
}

export function FeedSection({ settings, data, error, loading, onRetry, onAddCompanies, className }: FeedSectionProps) {
  const selectId = useId();
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [subjectKey, setSubjectKey] = useState("all");
  const now = useNow();

  const subjects = useMemo(() => subjectsOf(settings), [settings]);
  const terms = useMemo(
    () => settings.companies.flatMap((company) => [company.name, ...company.aliases]),
    [settings.companies],
  );
  const watched = useMemo(() => (data ? watchedItems(data.items, settings) : []), [data, settings]);

  if (!hasSubjects(settings)) {
    return (
      <section id="feed" aria-label="모은 소식" className={cn(SHEET, className)}>
        <Onboarding onAdd={onAddCompanies} />
      </section>
    );
  }

  const subject = subjects.find((candidate) => candidate.key === subjectKey) ?? null;
  const inSubject = subject ? watched.filter(subject.matches) : watched;
  const counts = countByCategory(inSubject);
  const shown = category === "all" ? inSubject : inSubject.filter((item) => item.category === category);
  const failed = data?.sources.filter((source) => source.failures > 0) ?? [];
  const allFailed =
    data !== null && data.sources.length > 0 && data.sources.every((source) => source.failures === source.attempts);
  const reference = now ?? (data ? new Date(data.generatedAt) : null);

  function resetFilters() {
    setCategory("all");
    setSubjectKey("all");
  }

  let body: React.ReactNode;
  if (!data) {
    body = error ? <ErrorState message={error} onRetry={onRetry} /> : <ListSkeleton />;
  } else if (allFailed && watched.length === 0) {
    body = <ErrorState message={failed[0]?.message ?? "출처에서 응답이 없습니다."} onRetry={onRetry} />;
  } else if (watched.length === 0) {
    body = loading ? <ListSkeleton /> : <NothingYet />;
  } else if (shown.length === 0) {
    body = (
      <div className="px-5 py-12 sm:px-8">
        <p className="text-[15px] text-ink-2">
          {subject ? `${subject.label}의 ` : ""}
          {category === "all" ? "소식이 없습니다." : `${CATEGORIES[category].label} 소식이 없습니다.`}
        </p>
        <Button size="sm" className="mt-4" onClick={resetFilters}>
          전체 보기
        </Button>
      </div>
    );
  } else {
    body = reference ? <DayGroups groups={groupByDay(shown)} terms={terms} now={reference} /> : <ListSkeleton />;
  }

  return (
    <section id="feed" aria-label="모은 소식" className={cn("min-w-0", className)}>
      {data?.fixtures ? (
        <p className="mb-3 rounded-md border border-dashed border-line-strong px-3 py-2 text-[13px] text-ink-2">
          예시 데이터 모드입니다. 아래 기사는 실제 기사가 아닙니다.
        </p>
      ) : null}

      <div className={SHEET}>
        <h2 className="sr-only">모은 소식</h2>
        <div className="sticky top-0 z-20 h-12 rounded-t-[10px] border-b border-line bg-panel">
          <CategoryTabs
            active={category}
            counts={data ? counts : null}
            total={data ? inSubject.length : null}
            onChange={setCategory}
          />
        </div>

        <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-2 sm:px-5">
          {subjects.length > 1 ? (
            <div className="relative">
              <label htmlFor={selectId} className="sr-only">
                대상으로 거르기
              </label>
              <select
                id={selectId}
                value={subject ? subject.key : "all"}
                onChange={(event) => setSubjectKey(event.target.value)}
                className="h-9 max-w-[16rem] appearance-none truncate rounded-md border border-line-strong bg-panel pl-3 pr-8 text-base text-ink sm:text-[14px]"
              >
                <option value="all">관심 목록 전체</option>
                {subjects.map((candidate) => (
                  <option key={candidate.key} value={candidate.key}>
                    {candidate.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-3"
              />
            </div>
          ) : (
            <p className="text-[14px] font-medium text-ink">{subjects[0]?.label}</p>
          )}
          <p className="flex items-center gap-1.5 text-[13px] text-ink-3" role="status">
            {loading ? (
              <>
                <LoaderCircle className="size-3.5 motion-safe:animate-spin" aria-hidden="true" />
                소식을 모으는 중
              </>
            ) : data ? (
              `${clockTime(new Date(data.generatedAt))}에 모은 소식`
            ) : null}
          </p>
        </div>

        {error && data ? (
          <Notice>
            <p>목록을 새로 불러오지 못해 이전 결과를 보여 주고 있습니다. {error}</p>
            <Button size="sm" className="mt-2" onClick={onRetry}>
              <RotateCw aria-hidden="true" />
              다시 시도
            </Button>
          </Notice>
        ) : null}
        {failed.length > 0 && !allFailed ? <PartialFailure sources={failed} /> : null}

        <div aria-busy={loading} className={cn("transition-opacity motion-reduce:transition-none", loading && data && "opacity-60")}>
          {body}
        </div>
      </div>
    </section>
  );
}

function DayGroups({ groups, terms, now }: { groups: DayGroup[]; terms: readonly string[]; now: Date }) {
  return groups.map((group, index) => {
    const label = dayLabel(group.key, now);
    const first = group.items[0];
    const headingId = `day-${group.key}`;
    return (
      <section key={group.key} aria-labelledby={headingId}>
        <h3
          id={headingId}
          className={cn(
            "sticky top-12 z-10 flex items-baseline gap-2 border-b border-line bg-panel-2 px-4 py-2 text-[13px] font-semibold text-ink-2 sm:px-5",
            index > 0 && "border-t",
          )}
        >
          {label}
          {(label === "오늘" || label === "어제") && first ? (
            <span className="font-normal text-ink-3">{longDay(new Date(first.publishedAt))}</span>
          ) : null}
          <span className="ml-auto font-normal tabular-nums text-ink-3">{group.items.length}건</span>
        </h3>
        <ul>
          {group.items.map((item) => (
            <ItemRow key={item.id} item={item} terms={terms} />
          ))}
        </ul>
      </section>
    );
  });
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5 border-b border-line bg-panel-2 px-4 py-3 text-[13px] leading-relaxed text-ink-2 sm:px-5">
      <CircleAlert className="mt-[3px] size-4 shrink-0 text-ink-3" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function PartialFailure({ sources }: { sources: SourceStatus[] }) {
  const shown = sources.slice(0, 3);
  const rest = sources.length - shown.length;
  return (
    <Notice>
      <p>일부 검색이 실패해 빠진 소식이 있을 수 있습니다. 잠시 뒤 다시 열면 다시 가져옵니다.</p>
      <ul className="mt-1 text-ink-3">
        {shown.map((source) => (
          <li key={source.id}>
            {source.label}: 검색 {source.attempts}건 중 {source.failures}건 실패
            {source.message ? ` (${source.message})` : ""}
          </li>
        ))}
        {rest > 0 ? <li>그 밖에 {rest}곳</li> : null}
      </ul>
    </Notice>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="px-5 py-12 sm:px-8" role="alert">
      <p className="text-[16px] font-semibold text-ink">소식을 불러오지 못했습니다</p>
      <p className="mt-2 max-w-[34em] text-[14px] leading-relaxed text-ink-2">{message}</p>
      <Button size="sm" className="mt-4" onClick={onRetry}>
        <RotateCw aria-hidden="true" />
        다시 시도
      </Button>
    </div>
  );
}

function NothingYet() {
  return (
    <div className="px-5 py-12 sm:px-8">
      <p className="text-[16px] font-semibold text-ink">아직 모인 소식이 없습니다</p>
      <p className="mt-2 max-w-[34em] text-[14px] leading-relaxed text-ink-2">
        기사 제목에 회사 이름이 나와야 목록에 들어옵니다. 회사를 부르는 다른 이름이 있으면 관심 기업 칸에 같은 회사
        이름과 함께 적어 더해 보세요. 예: KB국민은행 / 국민은행
      </p>
    </div>
  );
}

const SKELETON_WIDTHS = ["86%", "72%", "91%", "64%", "79%", "68%"];

function ListSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-[33px] border-b border-line bg-panel-2" />
      <div>
        {SKELETON_WIDTHS.map((width) => (
          <div key={width} className={`${ROW_GRID} border-t border-line py-4 first:border-t-0`}>
            <div className="mt-1 h-3 w-9 rounded-sm bg-ink/8 motion-safe:animate-pulse" />
            <div>
              <div className="h-4 rounded-sm bg-ink/8 motion-safe:animate-pulse" style={{ width }} />
              <div className="mt-2.5 h-3 w-36 rounded-sm bg-ink/6 motion-safe:animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
