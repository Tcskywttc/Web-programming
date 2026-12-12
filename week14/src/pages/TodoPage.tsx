import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { normalizeText } from "../todo";
import { useTodos } from "../hooks/useTodos";
import type { Filter, Todo } from "../todo";
import { loadTodos } from "../storage";
import { useTodoPersistence } from "../hooks/useTodoPersistence";
import { useTodoDiagnostics } from "../hooks/useTodoDiagnostics";
import TodoForm from "../components/TodoForm";
import TodoList from "../components/TodoList";
import ThemeToolbar from "../components/ThemeToolbar";
import { useTheme } from "../context/ThemeContext";

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "active", label: "未完成" },
  { value: "done", label: "已完成" },
];

export default function TodoPage() {
  const { theme } = useTheme();
  const [initial] = useState(loadTodos);
  const { todos, addTodo, toggleTodo, removeTodo, updateTodo, clearCompleted } = useTodos(
    initial.todos,
  );
  const [filter, setFilter] = useState<Filter>("all");
  const [editMessage, setEditMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const storageMessage = useTodoPersistence(todos, initial);
  useTodoDiagnostics(todos);

  const handleAdd = useCallback(
    (text: string): boolean => {
      if (normalizeText(text) === null) return false;
      addTodo(text);
      setEditMessage("");
      return true;
    },
    [addTodo],
  );

  const handleToggle = useCallback(
    (id: number): void => {
      if (import.meta.env.DEV) console.log("[toggle]", id);
      toggleTodo(id);
      setEditMessage("");
      if (filter !== "all") inputRef.current?.focus();
    },
    [toggleTodo, filter],
  );

  const handleDelete = useCallback(
    (id: number): void => {
      if (import.meta.env.DEV) console.log("[delete]", id);
      removeTodo(id);
      setEditMessage("");
      inputRef.current?.focus();
    },
    [removeTodo],
  );

  const handleEdit = useCallback(
    (todo: Todo): void => {
      const text = window.prompt("修改任务", todo.text);
      if (text === null) return;
      if (normalizeText(text) === null) {
        setEditMessage("请输入非空任务文字，且不要包含 script 标签。");
        return;
      }
      if (import.meta.env.DEV) console.log("[edit]", todo.id);
      updateTodo(todo.id, text);
      setEditMessage("");
    },
    [updateTodo],
  );

  const handleClear = useCallback(() => {
    clearCompleted();
    setEditMessage("");
    inputRef.current?.focus();
  }, [clearCompleted]);

  useEffect(() => {
    // 兼容 W10 的控制台清理入口，卸载时只移除自己的绑定。
    window.clearCompleted = handleClear;
    return () => {
      if (window.clearCompleted === handleClear) delete window.clearCompleted;
    };
  }, [handleClear]);

  const shown = useMemo(
    () =>
      todos.filter(
        (todo) =>
          filter === "all" || (filter === "done" ? todo.completed : !todo.completed),
      ),
    [todos, filter],
  );
  const done = todos.filter((todo) => todo.completed).length;

  return (
    <div className="todo-app" data-theme={theme}>
      <ThemeToolbar />
      <TodoForm onAdd={handleAdd} inputRef={inputRef} />
      <div className="todo-filters" role="group" aria-label="筛选待办事项">
        {filters.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            data-filter={value}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <p id="todo-summary" role="status">
        共 {todos.length} 项，已完成 {done} 项，未完成 {todos.length - done} 项
      </p>
      <p id="todo-storage-status" className="todo-storage-status" role="status">
        {[storageMessage, editMessage].filter(Boolean).join(" ")}
      </p>
      <TodoList
        todos={shown}
        onToggle={handleToggle}
        onDelete={handleDelete}
        onEdit={handleEdit}
      />
    </div>
  );
}
