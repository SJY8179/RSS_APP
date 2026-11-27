"use client";

import { Check, ChevronDown, Copy, Download } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { CategorySwatch } from "@/components/category-swatch";
import { Button } from "@/components/ui/button";
import { useCopy, useOrigin } from "@/hooks/use-browser";
import { feedQueryOf, hasSubjects, settingsActions, type Settings } from "@/hooks/use-settings";
import { CATEGORIES, CATEGORY_IDS } from "@/lib/categories";
import { companyQuery, feedPath, feedTitle } from "@/lib/feed-url";
import { buildOpml, type OpmlFeed } from "@/lib/opml";
import { SITE_NAME } from "@/lib/site";
import type { FeedQuery } from "@/lib/types";
import { cn } from "@/lib/utils";

/** 주소 칸에는 사람이 읽을 수 있게 풀어서 보여 준다. 복사할 때는 인코딩된 주소를 쓴다. */
function readableUrl(url: string): string {
  try {
    return decodeURIComponent(url.replace(/\+/g, " "));
  } catch {
    return url;
  }
}

interface SplitFeed extends OpmlFeed {
  label: string;
}

/** 기업마다 하나씩, 그리고 관심 산업과 금융위원회 보도자료를 묶은 피드 하나. */
function splitFeeds(origin: string, query: FeedQuery): SplitFeed[] {
  const feeds: SplitFeed[] = query.companies.map((company) => {
    const single = companyQuery(query, company);
    return { label: company.name, title: feedTitle(single), xmlUrl: `${origin}${feedPath(single)}`, htmlUrl: `${origin}/` };
  });
  if ((query.industries.length > 0 || query.includeFsc) && query.categories.includes("industry")) {
    const rest: FeedQuery = {
      companies: [],
      industries: query.industries,
      categories: ["industry"],
      includeFsc: query.includeFsc,
    };
    const label = [query.industries.length > 0 ? "관심 산업" : null, query.includeFsc ? "금융위원회" : null]
      .filter(Boolean)
      .join("과 ");
    feeds.push({ label, title: feedTitle(rest), xmlUrl: `${origin}${feedPath(rest)}`, htmlUrl: `${origin}/` });
  }
  return feeds;
}

function downloadText(filename: string, content: string, type: string) {
  const href = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1_000);
}

export function SubscribePanel({ settings, className }: { settings: Settings; className?: string }) {
  const headingId = useId();
  const origin = useOrigin();
  const { copiedKey, failedKey, copy } = useCopy();

  const query = feedQueryOf(settings);
  const url = origin && hasSubjects(settings) ? `${origin}${feedPath(query)}` : null;
  const feeds = url && origin ? splitFeeds(origin, query) : [];

  function downloadOpml() {
    downloadText("rss-app-feeds.opml", buildOpml(SITE_NAME, feeds, new Date()), "text/x-opml;charset=utf-8");
  }

  const heading = (
    <h2 id={headingId} className="text-[15px] font-semibold text-ink">
      RSS로 받기
    </h2>
  );
  const guideLink = (
    <Link
      href="/guide"
      className="mt-5 inline-block text-[13px] text-ink-2 underline decoration-line-strong underline-offset-[3px] hover:text-ink hover:decoration-ink-3"
    >
      구독 방법 자세히 보기
    </Link>
  );

  // 관심 목록이 비어 있으면 아직 고를 것이 없으므로 안내만 둔다.
  if (!hasSubjects(settings)) {
    return (
      <section aria-labelledby={headingId} className={cn("min-w-0", className)}>
        {heading}
        <p className="mt-1 text-[13px] leading-relaxed text-ink-3">
          관심 기업이나 산업을 추가하면 RSS 리더 앱에 넣을 피드 주소가 만들어집니다.
        </p>
        {guideLink}
      </section>
    );
  }

  return (
    <section aria-labelledby={headingId} className={cn("min-w-0", className)}>
      {heading}
      <p className="mt-1 text-[13px] leading-relaxed text-ink-3">
        RSS 리더 앱에 주소를 넣어 두면 새 소식을 앱에서 받아 볼 수 있습니다.
      </p>

      <fieldset className="mt-4">
        <legend className="text-[13px] font-medium text-ink-2">피드에 담을 정보 종류</legend>
        <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
          {CATEGORY_IDS.map((categoryId) => {
            const checked = settings.feedCategories.includes(categoryId);
            const locked = checked && settings.feedCategories.length === 1;
            return (
              <li key={categoryId}>
                <label
                  className={cn("flex items-center gap-2 text-[14px] text-ink", locked ? "cursor-not-allowed" : "cursor-pointer")}
                  title={locked ? "정보 종류를 하나 이상 골라야 합니다." : undefined}
                >
                  <input
                    type="checkbox"
                    className="size-4 shrink-0 accent-ink"
                    checked={checked}
                    disabled={locked}
                    onChange={() => settingsActions.toggleFeedCategory(categoryId)}
                  />
                  <CategorySwatch id={categoryId} />
                  {CATEGORIES[categoryId].label}
                </label>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-[12.5px] leading-relaxed text-ink-3">
          고른 종류만 주소에 담깁니다. 이 화면의 목록은 그대로입니다.
        </p>
      </fieldset>

      {url ? (
        <div className="mt-5">
          <p className="text-[13px] font-medium text-ink-2">피드 주소</p>
          <p className="mt-1.5 select-all break-all rounded-md border border-line bg-panel px-3 py-2 text-[13px] leading-relaxed text-ink-2">
            {readableUrl(url)}
          </p>
          <Button variant="primary" className="mt-2 w-full" onClick={() => copy(url, "main")}>
            {copiedKey === "main" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copiedKey === "main" ? "복사했습니다" : "피드 주소 복사"}
          </Button>
          {failedKey === "main" ? (
            <p role="alert" className="mt-2 text-[13px] text-danger">
              복사하지 못했습니다. 위 주소를 직접 선택해 복사하세요.
            </p>
          ) : null}
          <p className="mt-2 text-[12.5px] leading-relaxed text-ink-3">
            관심 목록이나 정보 종류를 바꾸면 주소도 바뀝니다. 바꾼 뒤에는 새 주소로 다시 구독하세요.
          </p>
        </div>
      ) : null}

      {feeds.length > 1 ? (
        <details className="group mt-5 border-t border-line pt-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[14px] font-medium text-ink [&::-webkit-details-marker]:hidden">
            나눠서 구독하기
            <ChevronDown
              className="size-4 text-ink-3 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </summary>
          <p className="mt-2 text-[12.5px] leading-relaxed text-ink-3">
            기업마다 피드를 따로 두면 리더 앱에서 기업별로 나눠 볼 수 있습니다.
          </p>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {feeds.map((feed) => (
              <li key={feed.xmlUrl} className="flex items-center justify-between gap-2 py-1">
                <span className="min-w-0 truncate text-[14px] text-ink-2">{feed.label}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copy(feed.xmlUrl, feed.xmlUrl)}
                  aria-label={`${feed.label} 피드 주소 복사`}
                >
                  {copiedKey === feed.xmlUrl ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                  {copiedKey === feed.xmlUrl ? "복사했습니다" : failedKey === feed.xmlUrl ? "복사 실패" : "복사"}
                </Button>
              </li>
            ))}
          </ul>
          <Button className="mt-3 w-full" onClick={downloadOpml}>
            <Download aria-hidden="true" />
            OPML 파일 내려받기
          </Button>
          <p className="mt-2 text-[12.5px] leading-relaxed text-ink-3">
            리더 앱에서 OPML 파일을 가져오면 위 피드가 한 번에 등록됩니다.
          </p>
        </details>
      ) : null}

      {guideLink}

      <p className="sr-only" aria-live="polite">
        {copiedKey ? "피드 주소를 복사했습니다." : failedKey ? "피드 주소를 복사하지 못했습니다." : ""}
      </p>
    </section>
  );
}
