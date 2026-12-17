import type { Filter, Todo } from "../todo";
import { isTodo, parseTodos } from "../validation";
const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");
export type Stats = { total: number; completed: number; active: number };

async function request(
  path: string,
  signal: AbortSignal,
  method = "GET",
  body?: unknown,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(base + path, {
      signal,
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: JSON.stringify(body),
    });
  } catch (err: unknown) {
    if (signal.aborted) throw err;
    throw new Error("网络连接失败，请检查网络。");
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}，服务请求失败。`);
  if (response.status === 204) return;
  let data: unknown;
  try {
    data = await response.json();
  } catch (err: unknown) {
    if (signal.aborted) throw err;
    throw new Error(
      err instanceof SyntaxError
        ? "解析失败，响应不是有效 JSON。"
        : "网络中断，读取响应失败。",
    );
  }
  checkBusiness(data);
  return data;
}

function checkBusiness(data: unknown) {
  if (data && typeof data === "object" && "success" in data && data.success === false) {
    const reason =
      "message" in data && typeof data.message === "string"
        ? data.message
        : "请求未被接受";
    throw new Error("业务失败，" + reason);
  }
}
export async function fetchTodos(filter: Filter, signal: AbortSignal) {
  const query = filter === "all" ? "" : "?filter=" + filter;
  const data = await request("/todos" + query, signal);
  const todos = Array.isArray(data) ? parseTodos(data) : null;
  if (!todos) throw new Error("解析失败，任务列表格式不正确。");
  return todos;
}
function single(data: unknown, id?: number) {
  if (!isTodo(data) || (id !== undefined && data.id !== id))
    throw new Error("解析失败，任务格式不正确。");
  return data;
}
export async function createTodo(text: string, signal: AbortSignal) {
  return single(await request("/todos", signal, "POST", { text }));
}
export async function replaceTodo(todo: Todo, signal: AbortSignal) {
  return single(await request("/todos/" + todo.id, signal, "PUT", todo), todo.id);
}
export async function deleteTodo(id: number, signal: AbortSignal) {
  await request("/todos/" + id, signal, "DELETE");
}
function count(n: unknown): n is number {
  return typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
}
function isStats(v: unknown): v is Stats {
  return (
    !!v &&
    typeof v === "object" &&
    "total" in v &&
    "active" in v &&
    "completed" in v &&
    count(v.total) &&
    count(v.active) &&
    count(v.completed) &&
    v.total === v.active + v.completed
  );
}
export async function fetchStats(signal: AbortSignal) {
  const data = await request("/stats", signal);
  if (!isStats(data)) throw new Error("解析失败，统计数据格式不正确。");
  return data;
}
