import { isTodoId, normalizeText } from "./todo";
import type { Todo } from "./todo";

export function isTodo(value: unknown): value is Todo {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    isTodoId(value.id) &&
    "text" in value &&
    typeof value.text === "string" &&
    normalizeText(value.text) === value.text &&
    "completed" in value &&
    typeof value.completed === "boolean"
  );
}

export function parseTodos(value: unknown): Todo[] | null {
  if (!Array.isArray(value)) return null;
  const items: unknown[] = value;
  const todos: Todo[] = [];
  const ids = new Set<number>();
  // 显式收窄每个外部数据项，避免 JSON 解析结果直接充当 Todo[]。
  for (const item of items) {
    if (!isTodo(item) || ids.has(item.id)) return null;
    ids.add(item.id);
    todos.push({ id: item.id, text: item.text, completed: item.completed });
  }
  return todos;
}
