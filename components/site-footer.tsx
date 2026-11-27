import Link from "next/link";
import { REPOSITORY_URL } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mx-auto max-w-[1200px] px-4 pb-12 pt-8 text-[13px] leading-relaxed text-ink-3 sm:px-6">
      <div className="max-w-[46em] space-y-1.5">
        <p>
          소식은 Google 뉴스 검색 결과와 금융위원회 보도자료에서 가져옵니다. 기사 제목, 링크, 언론사, 보도 시각만 보여
          주고 본문은 저장하지 않습니다. 기사의 저작권은 각 언론사에 있습니다.
        </p>
        <p>관심 목록은 이 브라우저에만 저장됩니다.</p>
      </div>
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
        <Link href="/guide" className="underline decoration-line-strong underline-offset-[3px] hover:text-ink-2">
          구독 방법과 분류 기준
        </Link>
        <a
          href={REPOSITORY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-line-strong underline-offset-[3px] hover:text-ink-2"
        >
          소스 코드
        </a>
      </p>
    </footer>
  );
}
