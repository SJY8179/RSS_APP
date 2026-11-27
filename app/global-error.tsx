"use client";

import "./globals.css";

/** 루트 레이아웃까지 실패했을 때 보이는 화면. 레이아웃을 대신하므로 html과 body를 직접 그린다. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ko">
      <body className="min-h-dvh bg-bg text-ink antialiased">
        <main className="mx-auto max-w-[680px] px-4 pt-16 sm:px-6">
          <h1 className="text-[24px] font-semibold text-ink">화면을 불러오지 못했습니다</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
            잠시 뒤 다시 시도해 주세요. 관심 목록은 이 브라우저에 그대로 남아 있습니다.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex h-10 items-center rounded-md bg-ink px-4 text-[14px] font-medium text-panel"
          >
            다시 시도
          </button>
        </main>
      </body>
    </html>
  );
}
