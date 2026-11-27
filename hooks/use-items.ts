"use client";

import { useCallback, useEffect, useState } from "react";
import type { ItemsResponse } from "@/lib/types";

interface Result {
  key: string;
  data?: ItemsResponse;
  error?: string;
}

/** 관심 목록을 연달아 고칠 때 요청이 몰리지 않도록 잠깐 기다렸다가 보낸다. */
const DEBOUNCE_MS = 350;

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function errorMessage(body: unknown, status: number): string {
  if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") {
    return body.error;
  }
  return `목록을 불러오지 못했습니다 (HTTP ${status}).`;
}

/**
 * /api/items 응답을 가져온다. path가 null이면 아무것도 하지 않는다.
 * 새 요청을 보내는 동안에는 직전 목록을 그대로 두고 loading만 true로 둔다.
 */
export function useItems(path: string | null) {
  const [result, setResult] = useState<Result | null>(null);
  const [nonce, setNonce] = useState(0);
  const requestKey = path === null ? null : `${path}#${nonce}`;

  useEffect(() => {
    if (path === null || requestKey === null) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(path, { signal: controller.signal, cache: "no-store", headers: { accept: "application/json" } })
        .then(async (response) => {
          const body = await readJson(response);
          if (!response.ok) throw new Error(errorMessage(body, response.status));
          return body as ItemsResponse;
        })
        .then((data) => setResult({ key: requestKey, data }))
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          const message =
            error instanceof TypeError
              ? "네트워크에 연결하지 못했습니다."
              : error instanceof Error
                ? error.message
                : "목록을 불러오지 못했습니다.";
          setResult({ key: requestKey, error: message });
        });
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [path, requestKey]);

  const reload = useCallback(() => setNonce((value) => value + 1), []);
  const isCurrent = requestKey !== null && result?.key === requestKey;

  return {
    data: result?.data ?? null,
    error: isCurrent ? (result?.error ?? null) : null,
    loading: requestKey !== null && !isCurrent,
    reload,
  };
}
