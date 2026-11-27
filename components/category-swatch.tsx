import type { CategoryId } from "@/lib/categories";
import { cn } from "@/lib/utils";

const SWATCH: Record<CategoryId, string> = {
  issue: "bg-[var(--c-issue)]",
  direction: "bg-[var(--c-direction)]",
  report: "bg-[var(--c-report)]",
  values: "bg-[var(--c-values)]",
  hiring: "bg-[var(--c-hiring)]",
  industry: "bg-[var(--c-industry)]",
};

/** 정보 종류를 구분하는 작은 색 조각. 글자 라벨과 함께 쓰고 색만으로 뜻을 전하지 않는다. */
export function CategorySwatch({ id, className }: { id: CategoryId; className?: string }) {
  return <span aria-hidden="true" className={cn("inline-block size-2 shrink-0 rounded-[2px]", SWATCH[id], className)} />;
}
