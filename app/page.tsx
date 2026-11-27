import { FeedApp } from "@/components/feed-app";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SITE_NAME } from "@/lib/site";

export default function HomePage() {
  return (
    <>
      <a
        href="#feed"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-panel focus:px-3 focus:py-2 focus:text-[14px] focus:text-ink focus:shadow-md"
      >
        소식 목록으로 건너뛰기
      </a>
      <SiteHeader />
      <main>
        <h1 className="sr-only">{SITE_NAME}</h1>
        <FeedApp />
      </main>
      <SiteFooter />
    </>
  );
}
