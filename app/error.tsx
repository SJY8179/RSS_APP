"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto max-w-[1200px] px-4 pb-8 pt-14 sm:px-6">
      <h1 className="text-[24px] font-semibold tracking-[-0.015em] text-ink">화면을 그리지 못했습니다</h1>
      <p className="mt-3 max-w-[34em] text-[15px] leading-relaxed text-ink-2">
        잠시 뒤 다시 시도해 주세요. 같은 문제가 계속되면 브라우저를 새로 고치세요. 관심 목록은 이 브라우저에 그대로
        남아 있습니다.
      </p>
      {error.digest ? <p className="mt-2 text-[13px] text-ink-3">오류 번호 {error.digest}</p> : null}
      <Button variant="primary" className="mt-6" onClick={reset}>
        다시 시도
      </Button>
    </main>
  );
}
