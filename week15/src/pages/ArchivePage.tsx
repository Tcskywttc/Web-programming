import { useCallback, useRef, useState } from "react";
import { useLocalTodos } from "../hooks/useLocalTodos";
import { useTheme } from "../context/ThemeContext";
import { normalizeText } from "../todo";
import type { Todo } from "../todo";
import TodoForm from "../components/TodoForm";
import TodoList from "../components/TodoList";
import ThemeToolbar from "../components/ThemeToolbar";

export default function ArchivePage() {
  const { todos, addTodo, toggleTodo, removeTodo, updateTodo } = useLocalTodos([]);
  const { theme } = useTheme();
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  const handleAdd = useCallback(
    (text: string): boolean => {
      if (!addTodo(text)) return false;
      setMessage("");
      return true;
    },
    [addTodo],
  );
  const handleDelete = useCallback(
    (id: number): void => {
      removeTodo(id);
      setMessage("");
      inputRef.current?.focus();
    },
    [removeTodo],
  );
  const handleEdit = useCallback(
    (todo: Todo): void => {
      const text = window.prompt("修改任务", todo.text);
      if (text === null) return;
      if (normalizeText(text) === null) {
        setMessage("请输入非空任务文字，且不要包含 script 标签。");
        return;
      }
      updateTodo(todo.id, text);
      setMessage("");
    },
    [updateTodo],
  );

  return (
    <section id="archive" className="todo">
      <h1>归档演示</h1>
      <p>
        这是独立的内存演示列表，不会接收或移动待办事项。离开本页或刷新后，演示任务会清空。
      </p>
      <div className="todo-app" data-theme={theme}>
        <ThemeToolbar />
        <TodoForm onAdd={handleAdd} inputRef={inputRef} />
        <p role="status">演示任务共 {todos.length} 项</p>
        <p role="status">{message}</p>
        <TodoList
          todos={todos}
          onToggle={toggleTodo}
          onDelete={handleDelete}
          onEdit={handleEdit}
        />
      </div>
    </section>
  );
}
