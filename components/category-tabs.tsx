"use client";

import { CATEGORIES, CATEGORY_IDS, type CategoryId } from "@/lib/categories";
import { cn } from "@/lib/utils";

export type CategoryFilter = CategoryId | "all";

interface CategoryTabsProps {
  active: CategoryFilter;
  /** 아직 응답이 없으면 null. 개수를 0으로 보이지 않게 숨긴다. */
  counts: Readonly<Record<CategoryId, number>> | null;
  total: number | null;
  onChange: (next: CategoryFilter) => void;
}

/** 정보 종류 필터. 고른 항목에는 형광펜 밑줄을 긋는다. */
export function CategoryTabs({ active, counts, total, onChange }: CategoryTabsProps) {
  const options: { id: CategoryFilter; label: string; count: number | null }[] = [
    { id: "all", label: "전체", count: total },
    ...CATEGORY_IDS.map((id) => ({ id, label: CATEGORIES[id].label, count: counts ? counts[id] : null })),
  ];

  return (
    <div
      role="group"
      aria-label="정보 종류로 거르기"
      className="scrollbar-none flex h-full items-stretch gap-0.5 overflow-x-auto px-2 sm:px-3"
    >
      {options.map((option) => {
        const selected = option.id === active;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.id)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 px-2.5 text-[14px] focus-visible:-outline-offset-2",
              selected ? "text-ink" : "text-ink-2 hover:text-ink",
            )}
          >
            {/* 굵기가 바뀌어도 폭이 흔들리지 않도록 굵은 글자 폭을 미리 잡아 둔다. */}
            <span className="inline-grid">
              <span className={cn("col-start-1 row-start-1", selected && "hl-underline font-semibold")}>
                {option.label}
              </span>
              <span aria-hidden="true" className="invisible col-start-1 row-start-1 font-semibold">
                {option.label}
              </span>
            </span>
            {option.count === null ? null : (
              <span className="text-[12.5px] tabular-nums text-ink-3">{option.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
