import { Fragment } from "react";
import { CategorySwatch } from "@/components/category-swatch";
import { CATEGORIES, type CategoryId } from "@/lib/categories";
import { clockTime } from "@/lib/date";
import { splitHighlights } from "@/lib/text";
import type { FeedItem } from "@/lib/types";

interface HighlightedTextProps {
  text: string;
  terms: readonly string[];
  /** 주면 형광펜이 그어지는 애니메이션을 이만큼 늦춰서 보여 준다. */
  sweepDelayMs?: number;
}

/** 관심 기업 이름이 나오는 부분에 형광펜을 칠한다. */
export function HighlightedText({ text, terms, sweepDelayMs }: HighlightedTextProps) {
  return splitHighlights(text, terms).map((segment, index) => {
    if (!segment.hit) return <Fragment key={index}>{segment.text}</Fragment>;
    return sweepDelayMs === undefined ? (
      <mark key={index} className="hl-mark">
        {segment.text}
      </mark>
    ) : (
      <mark key={index} className="hl-sweep" style={{ animationDelay: `${sweepDelayMs}ms` }}>
        {segment.text}
      </mark>
    );
  });
}

export function ItemMeta({ category, source, related }: { category: CategoryId; source: string; related: number }) {
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-ink-3">
      <span className="inline-flex items-center gap-1.5 text-ink-2">
        <CategorySwatch id={category} />
        {CATEGORIES[category].label}
      </span>
      <span>{related > 0 ? `${source} 외 ${related}곳` : source}</span>
    </p>
  );
}

export const ROW_GRID = "grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-3 px-4 sm:grid-cols-[3.25rem_minmax(0,1fr)] sm:px-5";

export function ItemRow({ item, terms }: { item: FeedItem; terms: readonly string[] }) {
  const published = new Date(item.publishedAt);
  return (
    <li className={`${ROW_GRID} border-t border-line py-3 first:border-t-0`}>
      <time dateTime={item.publishedAt} className="pt-[3px] text-[13px] tabular-nums text-ink-3">
        {clockTime(published)}
      </time>
      <div className="min-w-0">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[15px] font-medium leading-normal text-ink decoration-ink-3/70 underline-offset-[3px] hover:underline sm:text-base"
        >
          <HighlightedText text={item.title} terms={terms} />
          <span className="sr-only"> (새 창)</span>
        </a>
        <ItemMeta category={item.category} source={item.sourceName} related={item.related} />
      </div>
    </li>
  );
}
