import { useState, useEffect, useCallback } from "react";

export function messageOf(err: unknown) {
  return err instanceof Error ? err.message : "请求失败，请稍后重试。";
}

// 每次 effect 拥有独立的控制器和有效期。超时对用户可见，离页取消则静默。
export function useRequest<T>(read: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<{
    source: typeof read;
    data: T | null;
    loading: boolean;
    error: string;
  }>({ source: read, data: null, loading: true, error: "" });
  const [revision, bump] = useState(0);
  const retry = useCallback(() => bump((n) => n + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    const { signal } = controller;
    const timer = window.setTimeout(() => {
      controller.abort();
      setState((old) => ({ ...old, loading: false, error: "请求超时，请重试。" }));
    }, 8000);
    setState((old) => ({
      source: read,
      loading: true,
      error: "",
      data: old.source === read ? old.data : null,
    }));
    async function load() {
      try {
        const data = await read(signal);
        if (!signal.aborted) setState((old) => ({ ...old, data }));
      } catch (err: unknown) {
        if (!signal.aborted) setState((old) => ({ ...old, error: messageOf(err) }));
      } finally {
        window.clearTimeout(timer);
        if (!disposed && !signal.aborted) setState((old) => ({ ...old, loading: false }));
      }
    }
    void load();
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [read, revision]);
  if (state.source !== read) return { data: null, error: "", loading: true, retry };
  return { ...state, retry };
}
