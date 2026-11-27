"use client";

import { Check, Copy } from "lucide-react";
import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCopy, useOrigin } from "@/hooks/use-browser";
import { feedQueryOf, hasSubjects, useSettings } from "@/hooks/use-settings";
import { feedPath } from "@/lib/feed-url";
import { SITE_NAME } from "@/lib/site";

export function SiteHeader() {
  const settings = useSettings();
  const origin = useOrigin();
  const { copiedKey, failedKey, copy } = useCopy();
  const url = settings && origin && hasSubjects(settings) ? `${origin}${feedPath(feedQueryOf(settings))}` : null;
  const copied = copiedKey === "header";

  return (
    <header className="border-b border-line bg-panel">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-[16px] font-semibold tracking-[-0.01em] text-ink">
          <LogoMark className="size-[22px]" />
          {SITE_NAME}
        </Link>
        <nav aria-label="주요 메뉴" className="flex items-center gap-1 sm:gap-2">
          <Link href="/guide" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            구독 방법
          </Link>
          {url ? (
            <Button variant="primary" size="sm" onClick={() => copy(url, "header")}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? (
                "복사했습니다"
              ) : failedKey === "header" ? (
                "복사 실패"
              ) : (
                <>
                  <span className="hidden sm:inline">피드 </span>주소 복사
                </>
              )}
            </Button>
          ) : null}
        </nav>
      </div>
      <p className="sr-only" aria-live="polite">
        {copied ? "피드 주소를 복사했습니다." : failedKey === "header" ? "피드 주소를 복사하지 못했습니다." : ""}
      </p>
    </header>
  );
}
