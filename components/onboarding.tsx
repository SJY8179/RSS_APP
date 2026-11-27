"use client";

import { Plus } from "lucide-react";
import { HighlightedText, ItemMeta, ROW_GRID } from "@/components/item-row";
import { Button } from "@/components/ui/button";
import { EXAMPLE_COMPANIES, PREVIEW_ROWS } from "@/lib/examples";
import type { Company } from "@/lib/types";

/** 관심 목록이 비어 있을 때 소식 자리에 보여 준다. */
export function Onboarding({ onAdd }: { onAdd: (companies: readonly Company[]) => void }) {
  return (
    <div className="px-5 pb-9 pt-8 sm:px-8 sm:pb-11 sm:pt-11">
      <h2 className="max-w-[18em] text-[22px] font-semibold leading-snug tracking-[-0.015em] text-ink sm:text-[26px]">
        관심 기업을 추가하면 소식이 여기에 모입니다
      </h2>
      <p className="mt-3 max-w-[34em] text-[15px] leading-relaxed text-ink-2">
        기사 제목에 회사 이름이 나온 소식만 골라 최근 동향, 사업 방향, 리포트, 가치관, 채용·면접으로 나눕니다.
        같은 목록을 RSS 주소로 받아 리더 앱에서 볼 수도 있습니다.
      </p>

      <div className="mt-8">
        <h3 className="text-[15px] font-semibold text-ink">예시 기업으로 시작하기</h3>
        <p className="mt-1 text-[13px] text-ink-3">누르면 관심 기업에 들어갑니다. 필요 없으면 언제든 뺄 수 있습니다.</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {EXAMPLE_COMPANIES.map((company) => (
            <li key={company.name}>
              <button
                type="button"
                onClick={() => onAdd([company])}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-panel px-3.5 text-[14px] text-ink transition-colors hover:border-ink-3 hover:bg-panel-2 motion-reduce:transition-none"
              >
                <Plus className="size-3.5 text-ink-3" aria-hidden="true" />
                {company.name}
                <span className="sr-only"> 추가</span>
              </button>
            </li>
          ))}
        </ul>
        <Button variant="primary" className="mt-4" onClick={() => onAdd(EXAMPLE_COMPANIES)}>
          예시 {EXAMPLE_COMPANIES.length}곳 모두 추가
        </Button>
      </div>

      <figure className="mt-10 max-w-[640px] rounded-md border border-line bg-panel-2/70">
        <ul>
          {PREVIEW_ROWS.map((row, index) => (
            <li key={row.title} className={`${ROW_GRID} border-t border-line py-3 first:border-t-0`}>
              <span className="pt-[3px] text-[13px] tabular-nums text-ink-3">{row.time}</span>
              <div className="min-w-0">
                <p className="text-[15px] font-medium leading-normal text-ink">
                  <HighlightedText text={row.title} terms={[row.company]} sweepDelayMs={300 + index * 220} />
                </p>
                <ItemMeta category={row.category} source={row.source} related={row.related} />
              </div>
            </li>
          ))}
        </ul>
        <figcaption className="border-t border-line px-4 py-2.5 text-[12.5px] text-ink-3 sm:px-5">
          목록은 이렇게 보입니다. 가상의 회사로 만든 예시입니다.
        </figcaption>
      </figure>
    </div>
  );
}
