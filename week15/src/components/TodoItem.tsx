import { memo } from "react";
import type { Todo } from "../todo";
import { useTheme } from "../context/ThemeContext";

export interface TodoItemProps {
  todo: Todo;
  busy?: boolean;
  onToggle: (id: number, todo: Todo) => void;
  onDelete: (id: number) => void;
  onEdit: (todo: Todo) => void;
}

function TodoItem({ todo, busy = false, onToggle, onDelete, onEdit }: TodoItemProps) {
  const { theme } = useTheme();
  if (import.meta.env.DEV) console.log("[render TodoItem]", todo.id);
  return (
    <li
      className={todo.completed ? "todo-item done" : "todo-item"}
      data-id={todo.id}
      data-theme={theme}
      onClick={(event) => {
        // 保留点击行空白切换；按钮各自处理，冒泡不重复执行。
        if (!busy && event.target === event.currentTarget) onToggle(todo.id, todo);
      }}
    >
      <button
        type="button"
        disabled={busy}
        className="todo-toggle"
        aria-pressed={todo.completed}
        onClick={() => onToggle(todo.id, todo)}
      >
        {todo.text}
      </button>
      <button
        type="button"
        disabled={busy}
        className="todo-edit"
        aria-label={`编辑：${todo.text}`}
        onClick={() => onEdit(todo)}
      >
        编辑
      </button>
      <button
        type="button"
        disabled={busy}
        className="todo-delete"
        aria-label={`删除：${todo.text}`}
        onClick={() => onDelete(todo.id)}
      >
        <span>删除</span>
      </button>
    </li>
  );
}

export default memo(
  TodoItem,
  (a, b) =>
    a.todo.id === b.todo.id &&
    a.todo.text === b.todo.text &&
    a.todo.completed === b.todo.completed &&
    a.busy === b.busy &&
    a.onToggle === b.onToggle &&
    a.onEdit === b.onEdit &&
    a.onDelete === b.onDelete,
);
