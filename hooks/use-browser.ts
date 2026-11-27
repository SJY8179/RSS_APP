"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const MINUTE = 60_000;

function subscribeClock(listener: () => void): () => void {
  const timer = window.setInterval(listener, 15_000);
  document.addEventListener("visibilitychange", listener);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", listener);
  };
}

function minuteSnapshot(): number {
  return Math.floor(Date.now() / MINUTE) * MINUTE;
}

function noServerValue(): null {
  return null;
}

/** 분 단위로 갱신되는 현재 시각. 서버 렌더링 중에는 null. */
export function useNow(): Date | null {
  const time = useSyncExternalStore<number | null>(subscribeClock, minuteSnapshot, noServerValue);
  return useMemo(() => (time === null ? null : new Date(time)), [time]);
}

function subscribeNothing(): () => void {
  return () => {};
}

function originSnapshot(): string {
  return window.location.origin;
}

/** 지금 열려 있는 주소의 origin. 복사할 피드 주소를 만들 때 쓴다. */
export function useOrigin(): string | null {
  return useSyncExternalStore<string | null>(subscribeNothing, originSnapshot, noServerValue);
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 권한이 없거나 보안 컨텍스트가 아니면 아래 방법을 쓴다.
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

/** 복사하고, 어떤 버튼에서 복사했는지 잠깐 기억한다. 실패하면 failedKey에 남긴다. */
export function useCopy(resetMs = 2_000) {
  const [state, setState] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const sequence = useRef(0);

  useEffect(() => {
    if (state === null) return;
    const timer = window.setTimeout(() => setState(null), state.ok ? resetMs : resetMs * 2);
    return () => window.clearTimeout(timer);
  }, [state, resetMs]);

  const copy = useCallback(async (text: string, key: string): Promise<boolean> => {
    const ok = await writeClipboard(text);
    sequence.current += 1;
    setState({ key, ok, at: sequence.current });
    return ok;
  }, []);

  return {
    copiedKey: state?.ok ? state.key : null,
    failedKey: state && !state.ok ? state.key : null,
    copy,
  };
}
