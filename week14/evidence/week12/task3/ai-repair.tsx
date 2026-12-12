// W12 教师靶子的独立修复稿；正式工程另有损坏存储原文保护。
import { useEffect, useState } from "react";
import { parseStoredTodos } from "../../../src/storage";
import { addTodo } from "../../../src/todo";
import type { Todo } from "../../../src/todo";

export function loadTodos(): Todo[] {
  try {
    const saved = localStorage.getItem("todos");
    if (saved === null) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parseStoredTodos(parsed) ?? [];
  } catch {
    return [];
  }
}

export default function RepairedTodoApp() {
  const [todos, setTodos] = useState<Todo[]>(loadTodos);
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("todos", JSON.stringify(todos));
      setMessage("");
    } catch {
      setMessage("当前任务无法保存，刷新后可能丢失。");
    }
  }, [todos]);

  return (
    <div>
      <input
        aria-label="修复稿任务"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button
        type="button"
        onClick={() => {
          setTodos((previous) => addTodo(previous, text));
        }}
      >
        添加
      </button>
      <p role="status">{message}</p>
      <ul>
        {todos.map((todo) => (
          <li key={todo.id}>{todo.text}</li>
        ))}
      </ul>
    </div>
  );
}
