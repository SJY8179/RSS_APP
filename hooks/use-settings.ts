"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";
import { CATEGORY_IDS, type CategoryId } from "@/lib/categories";
import {
  LIMITS,
  normalizeCategories,
  normalizeCompanies,
  normalizeIndustries,
  parseCompanyInput,
  sanitizeName,
} from "@/lib/query";
import type { Company, FeedQuery } from "@/lib/types";

/** 관심 목록과 피드 설정. 이 브라우저의 localStorage에만 저장한다. */
export interface Settings {
  companies: Company[];
  industries: string[];
  includeFsc: boolean;
  /** RSS 주소에 담을 정보 종류. 웹 목록은 항상 전체를 보여 준다. */
  feedCategories: CategoryId[];
}

export const DEFAULT_SETTINGS: Settings = {
  companies: [],
  industries: [],
  // 금융위원회 RSS는 배포 환경에서 응답하지 않을 때가 있어 기본으로 끄고, 필요한 사람만 켠다.
  includeFsc: false,
  feedCategories: [...CATEGORY_IDS],
};

const STORAGE_KEY = "rss-app/settings/v1";

const storedSchema = z.object({
  companies: z
    .array(z.object({ name: z.string(), aliases: z.array(z.string()).optional() }))
    .optional(),
  industries: z.array(z.string()).optional(),
  includeFsc: z.boolean().optional(),
  feedCategories: z.array(z.string()).optional(),
});

function fromStored(raw: string | null): Settings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return DEFAULT_SETTINGS;
    const data = parsed.data;
    return {
      companies: normalizeCompanies(
        (data.companies ?? []).map((company) => ({ name: company.name, aliases: company.aliases ?? [] })),
      ),
      industries: normalizeIndustries(data.industries ?? []),
      includeFsc: data.includeFsc ?? DEFAULT_SETTINGS.includeFsc,
      feedCategories: normalizeCategories(data.feedCategories ?? DEFAULT_SETTINGS.feedCategories),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

let cache: { raw: string | null; value: Settings } | null = null;
/** 사생활 보호 모드 등으로 저장소를 쓸 수 없으면 메모리에만 둔다. */
let memoryOnly = false;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    memoryOnly = true;
    return null;
  }
}

function getSnapshot(): Settings {
  if (memoryOnly && cache) return cache.value;
  const raw = readRaw();
  if (cache && cache.raw === raw) return cache.value;
  cache = { raw, value: fromStored(raw) };
  return cache.value;
}

function getServerSnapshot(): Settings | null {
  return null;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function commit(next: Settings): void {
  const raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    memoryOnly = true;
  }
  cache = { raw, value: next };
  for (const listener of listeners) listener();
}

/** 하이드레이션 전에는 null. 그 뒤로는 저장된 설정. */
export function useSettings(): Settings | null {
  return useSyncExternalStore<Settings | null>(subscribe, getSnapshot, getServerSnapshot);
}

/** 소식을 모을 대상(기업이나 산업)이 하나라도 있는지 */
export function hasSubjects(settings: Settings): boolean {
  return settings.companies.length > 0 || settings.industries.length > 0;
}

/** RSS 주소에 담는 조건. 고른 정보 종류만 담는다. */
export function feedQueryOf(settings: Settings): FeedQuery {
  return {
    companies: settings.companies,
    industries: settings.industries,
    categories: settings.feedCategories,
    includeFsc: settings.includeFsc,
  };
}

/** 웹 목록 조건. 정보 종류는 화면에서 거르므로 전부 받는다. */
export function listQueryOf(settings: Settings): FeedQuery {
  return { ...feedQueryOf(settings), categories: [...CATEGORY_IDS] };
}

export type AddResult<T> = { ok: true; value: T; merged?: boolean } | { ok: false; message: string };

function sameName(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

export const settingsActions = {
  /** 이미 있는 회사면 새로 적은 다른 이름만 더한다. */
  addCompany(company: Company): AddResult<Company> {
    const current = getSnapshot();
    const index = current.companies.findIndex((existing) => sameName(existing.name, company.name));
    const existing = current.companies[index];
    if (existing) {
      const [merged] = normalizeCompanies([
        { name: existing.name, aliases: [...existing.aliases, ...company.aliases] },
      ]);
      if (!merged || merged.aliases.length === existing.aliases.length) {
        const full = company.aliases.length > 0 && existing.aliases.length >= LIMITS.namesPerCompany - 1;
        return {
          ok: false,
          message: full
            ? `다른 이름은 ${LIMITS.namesPerCompany - 1}개까지 넣을 수 있습니다.`
            : "이미 목록에 있는 회사입니다.",
        };
      }
      commit({
        ...current,
        companies: current.companies.map((item, position) => (position === index ? merged : item)),
      });
      return { ok: true, value: merged, merged: true };
    }
    if (current.companies.length >= LIMITS.companies) {
      return { ok: false, message: `관심 기업은 ${LIMITS.companies}곳까지 넣을 수 있습니다.` };
    }
    commit({ ...current, companies: [...current.companies, company] });
    return { ok: true, value: company };
  },

  addCompanyFromInput(input: string): AddResult<Company> {
    const company = parseCompanyInput(input);
    if (!company) return { ok: false, message: "회사 이름에는 글자나 숫자가 들어가야 합니다." };
    return settingsActions.addCompany(company);
  },

  /** 뺀 기업의 이름과 원래 자리. 되돌리기에 쓴다. */
  removeCompany(name: string): { company: Company; index: number } | null {
    const current = getSnapshot();
    const index = current.companies.findIndex((company) => company.name === name);
    const company = current.companies[index];
    if (!company) return null;
    commit({ ...current, companies: current.companies.filter((_, position) => position !== index) });
    return { company, index };
  },

  /** 뺐던 기업을 원래 자리에 다시 넣는다. 그사이 같은 이름이 들어왔거나 꽉 찼으면 넣지 않는다. */
  restoreCompany(company: Company, index: number): boolean {
    const current = getSnapshot();
    if (current.companies.some((existing) => sameName(existing.name, company.name))) return false;
    if (current.companies.length >= LIMITS.companies) return false;
    const companies = [...current.companies];
    companies.splice(Math.min(index, companies.length), 0, company);
    commit({ ...current, companies });
    return true;
  },

  addIndustry(input: string): AddResult<string> {
    const current = getSnapshot();
    const name = sanitizeName(input);
    if (!name) return { ok: false, message: "산업 이름에는 글자나 숫자가 들어가야 합니다." };
    if (current.industries.some((existing) => sameName(existing, name))) {
      return { ok: false, message: "이미 목록에 있는 산업입니다." };
    }
    if (current.industries.length >= LIMITS.industries) {
      return { ok: false, message: `관심 산업은 ${LIMITS.industries}개까지 넣을 수 있습니다.` };
    }
    commit({ ...current, industries: [...current.industries, name] });
    return { ok: true, value: name };
  },

  removeIndustry(name: string): void {
    const current = getSnapshot();
    commit({ ...current, industries: current.industries.filter((industry) => industry !== name) });
  },

  setIncludeFsc(includeFsc: boolean): void {
    commit({ ...getSnapshot(), includeFsc });
  },

  /** 마지막 하나는 끌 수 없다. 끄지 못하면 false. */
  toggleFeedCategory(id: CategoryId): boolean {
    const current = getSnapshot();
    const enabled = current.feedCategories.includes(id);
    if (enabled && current.feedCategories.length === 1) return false;
    const next = enabled
      ? current.feedCategories.filter((category) => category !== id)
      : CATEGORY_IDS.filter((category) => category === id || current.feedCategories.includes(category));
    commit({ ...current, feedCategories: next });
    return true;
  },
};
