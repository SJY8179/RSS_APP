"use client";

import { useState } from "react";
import { FeedSection } from "@/components/feed-section";
import { SubscribePanel } from "@/components/subscribe-panel";
import { WatchlistPanel } from "@/components/watchlist-panel";
import { useItems } from "@/hooks/use-items";
import { hasSubjects, listQueryOf, settingsActions, useSettings } from "@/hooks/use-settings";
import { itemsPath } from "@/lib/feed-url";
import type { Company } from "@/lib/types";

/**
 * 첫 화면. 왼쪽(작은 화면에서는 위)에 관심 목록, 오른쪽에 모은 소식, 그 아래에 RSS 설정을 둔다.
 * 작은 화면에서는 관심 목록, 소식, RSS 설정 순서로 쌓인다.
 */
export function FeedApp() {
  const settings = useSettings();
  const [recent, setRecent] = useState<readonly string[]>([]);
  const path = settings && hasSubjects(settings) ? itemsPath(listQueryOf(settings)) : null;
  const { data, error, loading, reload } = useItems(path);

  if (!settings) return <AppShellSkeleton />;

  function addCompanies(companies: readonly Company[]) {
    const added: string[] = [];
    for (const company of companies) {
      const result = settingsActions.addCompany(company);
      if (result.ok) added.push(result.value.name);
    }
    if (added.length === 0) return;
    setRecent(added);
    // 작은 화면에서는 예시를 누른 자리가 목록 중간이라, 목록 머리가 화면 위로 지나가 있으면 끌어온다.
    const feed = document.getElementById("feed");
    if (feed && feed.getBoundingClientRect().top < 0) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      feed.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
  }

  return (
    <div className="mx-auto grid max-w-[1200px] items-start gap-6 px-4 pb-4 pt-5 sm:px-6 lg:grid-cols-[288px_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-10 lg:pt-8">
      <WatchlistPanel
        settings={settings}
        recent={recent}
        onAdded={setRecent}
        className="lg:col-start-1 lg:row-start-1"
      />
      <FeedSection
        settings={settings}
        data={data}
        error={error}
        loading={loading}
        onRetry={reload}
        onAddCompanies={addCompanies}
        className="lg:col-start-2 lg:row-span-2 lg:row-start-1"
      />
      <SubscribePanel settings={settings} className="lg:col-start-1 lg:row-start-2" />
    </div>
  );
}

/** 저장된 관심 목록을 읽기 전(서버 렌더링, 하이드레이션 직후)에 자리를 잡아 둔다. */
function AppShellSkeleton() {
  return (
    <div
      aria-busy="true"
      className="mx-auto grid max-w-[1200px] items-start gap-6 px-4 pb-4 pt-5 sm:px-6 lg:grid-cols-[288px_minmax(0,1fr)] lg:gap-x-10 lg:pt-8"
    >
      <p className="sr-only">관심 목록을 불러오는 중입니다.</p>
      <div aria-hidden="true" className="space-y-3">
        <div className="h-5 w-24 rounded-sm bg-ink/8" />
        <div className="h-10 rounded-md bg-ink/6" />
        <div className="h-24 rounded-md bg-ink/5" />
      </div>
      <div aria-hidden="true" className="h-[420px] rounded-[10px] border border-line bg-panel" />
    </div>
  );
}
