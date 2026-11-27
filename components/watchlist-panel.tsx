"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { hasSubjects, settingsActions, type Settings } from "@/hooks/use-settings";
import { withEul } from "@/lib/josa";
import { LIMITS } from "@/lib/query";
import type { Company } from "@/lib/types";
import { cn } from "@/lib/utils";

interface WatchlistPanelProps {
  settings: Settings;
  /** 방금 추가한 기업 이름. 이 이름들에는 형광펜이 그어지는 애니메이션을 보여 준다. */
  recent: readonly string[];
  onAdded: (names: readonly string[]) => void;
  className?: string;
}

interface Message {
  text: string;
  error: boolean;
}

function describedBy(...ids: (string | false | null | undefined)[]): string {
  return ids.filter(Boolean).join(" ");
}

function Count({ value, max, unit }: { value: number; max: number; unit: string }) {
  return (
    <span className="text-[13px] tabular-nums text-ink-3">
      <span aria-hidden="true">
        {value}/{max}
      </span>
      <span className="sr-only">
        {max}
        {unit} 중 {value}
        {unit}
      </span>
    </span>
  );
}

export function WatchlistPanel({ settings, recent, onAdded, className }: WatchlistPanelProps) {
  const baseId = useId();
  const id = (suffix: string) => `${baseId}-${suffix}`;

  const [companyDraft, setCompanyDraft] = useState("");
  const [companyMessage, setCompanyMessage] = useState<Message | null>(null);
  const [industryDraft, setIndustryDraft] = useState("");
  const [industryError, setIndustryError] = useState<string | null>(null);
  const [removed, setRemoved] = useState<{ company: Company; index: number } | null>(null);
  const [open, setOpen] = useState(false);
  const undoRef = useRef<HTMLButtonElement>(null);

  // 빼기 버튼이 사라지면 초점이 갈 곳을 잃으므로 되돌리기 버튼으로 옮긴다.
  useEffect(() => {
    if (removed) undoRef.current?.focus();
  }, [removed]);

  const empty = !hasSubjects(settings);
  const expanded = open || empty;
  const { companies, industries } = settings;

  function submitCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!companyDraft.trim()) {
      setCompanyMessage({ text: "회사 이름을 적어 주세요.", error: true });
      return;
    }
    const result = settingsActions.addCompanyFromInput(companyDraft);
    if (!result.ok) {
      setCompanyMessage({ text: result.message, error: true });
      return;
    }
    setCompanyDraft("");
    setRemoved(null);
    setCompanyMessage(result.merged ? { text: `${result.value.name}에 다른 이름을 더했습니다.`, error: false } : null);
    onAdded([result.value.name]);
  }

  function removeCompany(name: string) {
    setCompanyMessage(null);
    setRemoved(settingsActions.removeCompany(name));
  }

  function undoRemove() {
    if (!removed) return;
    if (settingsActions.restoreCompany(removed.company, removed.index)) {
      onAdded([removed.company.name]);
    } else {
      setCompanyMessage({ text: `${withEul(removed.company.name)} 다시 넣지 못했습니다.`, error: true });
    }
    setRemoved(null);
  }

  function submitIndustry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!industryDraft.trim()) {
      setIndustryError("산업 이름을 적어 주세요.");
      return;
    }
    const result = settingsActions.addIndustry(industryDraft);
    if (!result.ok) {
      setIndustryError(result.message);
      return;
    }
    setIndustryDraft("");
    setIndustryError(null);
  }

  const summaryNames = companies.map((company) => company.name);
  const summary =
    summaryNames.length > 2
      ? `${summaryNames.slice(0, 2).join(", ")} 외 ${summaryNames.length - 2}곳`
      : summaryNames.join(", ") || industries.join(", ");

  return (
    <section aria-label="관심 목록" className={cn("min-w-0", className)}>
      {empty ? null : (
        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-line bg-panel px-4 py-3 lg:hidden">
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-ink">
              관심 기업 {companies.length}곳{industries.length > 0 ? `, 산업 ${industries.length}개` : ""}
            </p>
            <p className="truncate text-[13px] text-ink-3">{summary}</p>
          </div>
          <Button size="sm" aria-expanded={expanded} aria-controls={id("body")} onClick={() => setOpen((value) => !value)}>
            {expanded ? "접기" : "편집"}
          </Button>
        </div>
      )}

      <div id={id("body")} className={cn(expanded ? "block" : "hidden", "lg:block", !empty && "mt-5 lg:mt-0")}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 id={id("company")} className="text-[15px] font-semibold text-ink">
            관심 기업
          </h2>
          <Count value={companies.length} max={LIMITS.companies} unit="곳" />
        </div>
        <form onSubmit={submitCompany} noValidate className="mt-2 flex gap-2">
          <Input
            value={companyDraft}
            onChange={(event) => {
              setCompanyDraft(event.target.value);
              if (companyMessage?.error) setCompanyMessage(null);
            }}
            placeholder="회사 이름"
            autoComplete="off"
            enterKeyHint="done"
            maxLength={100}
            aria-labelledby={id("company")}
            aria-describedby={describedBy(id("company-help"), companyMessage && id("company-message"))}
            aria-invalid={companyMessage?.error ? true : undefined}
          />
          <Button type="submit" variant="primary">
            추가
          </Button>
        </form>
        <p id={id("company-help")} className="mt-1.5 text-[12.5px] leading-relaxed text-ink-3">
          다른 이름은 /로 함께 적습니다. <span className="whitespace-nowrap">예: KB국민은행 / 국민은행</span>
        </p>
        {companyMessage ? (
          <p
            id={id("company-message")}
            role={companyMessage.error ? "alert" : "status"}
            className={cn("mt-1 text-[13px]", companyMessage.error ? "text-danger" : "text-ink-2")}
          >
            {companyMessage.text}
          </p>
        ) : null}

        {companies.length > 0 ? (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {companies.map((company) => {
              const order = recent.indexOf(company.name);
              return (
                <li key={company.name} className="flex items-center justify-between gap-2 py-1">
                  <p className="min-w-0 py-1 text-[15px] leading-snug text-ink">
                    <span
                      className={order >= 0 ? "hl-sweep" : "hl-mark"}
                      style={order >= 0 ? { animationDelay: `${order * 110}ms` } : undefined}
                    >
                      {company.name}
                    </span>
                    {company.aliases.length > 0 ? (
                      <span className="ml-1.5 text-[13px] text-ink-3">/ {company.aliases.join(" / ")}</span>
                    ) : null}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeCompany(company.name)}
                    aria-label={`${company.name} 빼기`}
                  >
                    <X aria-hidden="true" />
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : null}

        {removed ? (
          <p role="status" className="mt-2 flex flex-wrap items-center gap-x-2 text-[13px] text-ink-2">
            {withEul(removed.company.name)} 목록에서 뺐습니다.
            <button
              ref={undoRef}
              type="button"
              onClick={undoRemove}
              className="font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink"
            >
              되돌리기
            </button>
          </p>
        ) : null}

        <div className="mt-8 flex items-baseline justify-between gap-3">
          <h2 id={id("industry")} className="text-[15px] font-semibold text-ink">
            관심 산업
          </h2>
          <Count value={industries.length} max={LIMITS.industries} unit="개" />
        </div>
        <form onSubmit={submitIndustry} noValidate className="mt-2 flex gap-2">
          <Input
            value={industryDraft}
            onChange={(event) => {
              setIndustryDraft(event.target.value);
              if (industryError) setIndustryError(null);
            }}
            placeholder="예: 은행, 반도체"
            autoComplete="off"
            enterKeyHint="done"
            maxLength={100}
            aria-labelledby={id("industry")}
            aria-describedby={describedBy(id("industry-help"), industryError && id("industry-error"))}
            aria-invalid={industryError ? true : undefined}
          />
          <Button type="submit">추가</Button>
        </form>
        <p id={id("industry-help")} className="mt-1.5 text-[12.5px] leading-relaxed text-ink-3">
          제목에 이 낱말이 들어간 업계 소식을 산업·규제로 모읍니다.
        </p>
        {industryError ? (
          <p id={id("industry-error")} role="alert" className="mt-1 text-[13px] text-danger">
            {industryError}
          </p>
        ) : null}
        {industries.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {industries.map((industry) => (
              <li
                key={industry}
                className="inline-flex h-8 items-center gap-0.5 rounded-full border border-line-strong bg-panel pl-3 pr-1 text-[14px] text-ink"
              >
                {industry}
                <button
                  type="button"
                  onClick={() => settingsActions.removeIndustry(industry)}
                  aria-label={`${industry} 빼기`}
                  className="grid size-6 place-items-center rounded-full text-ink-3 hover:bg-ink/6 hover:text-ink"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-8 flex items-start justify-between gap-4 border-t border-line pt-5">
          <div>
            <p id={id("fsc")} className="text-[14px] font-medium text-ink">
              금융위원회 보도자료
            </p>
            <p id={id("fsc-desc")} className="mt-0.5 text-[13px] leading-relaxed text-ink-3">
              산업·규제에 함께 담습니다. 금융권 기업을 볼 때 켜 두세요.
            </p>
          </div>
          <Switch
            checked={settings.includeFsc}
            onCheckedChange={settingsActions.setIncludeFsc}
            aria-labelledby={id("fsc")}
            aria-describedby={id("fsc-desc")}
            className="mt-0.5"
          />
        </div>
      </div>
    </section>
  );
}
