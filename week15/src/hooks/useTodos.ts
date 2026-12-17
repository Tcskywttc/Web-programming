import { useCallback, useEffect, useRef, useState } from "react";
import { createTodo, replaceTodo, deleteTodo, fetchTodos } from "../api/todos";
import { messageOf, useRequest } from "./useRequest";
import type { Filter, Todo } from "../todo";

type Write = (signal: AbortSignal) => Promise<unknown>;
type Key = number | "add" | "clear";

function isLocked(active: Map<Key, AbortController>, key: Key) {
  return active.has(key) || active.has("clear") || (key === "clear" && active.size > 0);
}

async function removeCompleted(signal: AbortSignal) {
  const completed = await fetchTodos("done", signal);
  const results = await Promise.allSettled(
    completed.map((t) => deleteTodo(t.id, signal)),
  );
  const failed = results.filter((r) => r.status === "rejected").length;
  if (failed) throw Error(`清理时有 ${failed} 项删除失败，请核对列表。`);
}

export function useTodos(filter: Filter, refreshStats: () => void) {
  const read = useCallback((signal: AbortSignal) => fetchTodos(filter, signal), [filter]);
  const { data, loading, error, retry } = useRequest(read);
  const locks = useRef(new Map<Key, AbortController>());
  const [pending, setPending] = useState(new Set<Key>());
  const [messages, setMessages] = useState(new Map<Key, string>());
  // 写入已确认但新列表尚未返回时，旧行仍不可编辑。
  const [syncing, setSyncing] = useState(new Set<Key>());
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    setSaved(false);
    setSyncing(new Set());
  }, [data, filter]);
  useEffect(() => {
    const active = locks.current;
    return () => {
      active.forEach((c) => c.abort());
      active.clear();
    };
  }, []);
  const run = useCallback(
    async (key: Key, write: Write) => {
      const active = locks.current;
      if (isLocked(active, key)) return false;
      const controller = new AbortController();
      active.set(key, controller);
      setPending(new Set(active.keys()));
      setMessages((old) => {
        const next = new Map(old);
        next.delete(key);
        return next;
      });
      setSaved(false);
      const timer = window.setTimeout(() => controller.abort(), 8000);
      try {
        await write(controller.signal);
        if (!controller.signal.aborted) {
          setSaved(true);
          if (key !== "add") setSyncing((old) => new Set(old).add(key));
        }
        return !controller.signal.aborted;
      } catch (err: unknown) {
        if (active.has(key)) {
          const reason = controller.signal.aborted ? "写入超时。" : messageOf(err);
          setMessages((old) => new Map(old).set(key, reason + " 请先核对列表再重试。"));
        }
        return false;
      } finally {
        window.clearTimeout(timer);
        if (active.delete(key)) {
          setPending(new Set(active.keys()));
          retry();
          refreshStats();
        }
      }
    },
    [retry, refreshStats],
  );
  const add = useCallback(
    (text: string) => run("add", (s) => createTodo(text, s)),
    [run],
  );
  const update = useCallback(
    (todo: Todo) => run(todo.id, (s) => replaceTodo(todo, s)),
    [run],
  );
  const remove = useCallback((id: number) => run(id, (s) => deleteTodo(id, s)), [run]);
  const clear = useCallback(() => run("clear", removeCompleted), [run]);
  return {
    todos: data,
    loading,
    error,
    retry,
    pending: new Set([...pending, ...syncing]),
    add,
    update,
    remove,
    clear,
    writeError: [...messages.values()].join(" "),
    saved,
  };
}
