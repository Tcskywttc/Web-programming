import { useCallback, useState } from "react";
import {
  addTodo as add,
  toggleTodo as toggle,
  removeTodo as remove,
  updateTodo as update,
  clearCompleted as clear,
  normalizeText,
} from "../todo";
import type { Todo } from "../todo";

// 每次调用拥有独立状态；持久化由调用页面自行组合。
export function useLocalTodos(initial: Todo[] | (() => Todo[]) = []) {
  const [todos, setTodos] = useState<Todo[]>(initial);

  const addTodo = useCallback((text: string): boolean => {
    if (normalizeText(text) === null) return false;
    setTodos((previous) => add(previous, text));
    return true;
  }, []);
  const toggleTodo = useCallback((id: number): void => {
    setTodos((previous) => toggle(previous, id));
  }, []);
  const removeTodo = useCallback((id: number): void => {
    setTodos((previous) => remove(previous, id));
  }, []);
  const updateTodo = useCallback((id: number, text: string): void => {
    setTodos((previous) => update(previous, id, text));
  }, []);
  const clearCompleted = useCallback((): void => {
    setTodos((previous) => clear(previous));
  }, []);

  return { todos, addTodo, toggleTodo, removeTodo, updateTodo, clearCompleted };
}
