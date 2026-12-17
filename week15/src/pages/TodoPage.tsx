import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { isFilter, normalizeText } from "../todo";
import type { Todo, Filter } from "../todo";
import { useTodos } from "../hooks/useTodos";
import { useStats } from "../hooks/useStats";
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
const empty: Todo[] = [];
const apiNote =
  import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL !== "/api"
    ? "任务来源 · " + import.meta.env.VITE_API_URL + "/todos"
    : "本地 Mock · /api/todos · 服务重启后恢复示例任务";

function Summary({ stats }: { stats: ReturnType<typeof useStats> }) {
  const { data, error, loading, retry } = stats;
  if (error)
    return (
      <p role="alert">
        统计加载失败，{error}{" "}
        <button className="plain" onClick={retry}>
          重试统计
        </button>
      </p>
    );
  if (!data) return <p role="status">正在加载统计…</p>;
  return (
    <p id="todo-summary" role="status">
      共 {data.total} 项，已完成 {data.completed} 项，未完成 {data.active} 项
      {loading ? " · 更新中" : ""}
    </p>
  );
}

function pickFilter(raw: string | null): Filter {
  return isFilter(raw) ? raw : "all";
}
export default function TodoPage() {
  const { theme } = useTheme();
  const [params, setParams] = useSearchParams();
  const raw = params.get("filter");
  const filter = pickFilter(raw);
  const stats = useStats();
  const {
    todos,
    loading,
    error,
    retry,
    pending,
    add,
    update,
    remove,
    clear,
    writeError,
    saved,
  } = useTodos(filter, stats.retry);
  const inputRef = useRef<HTMLInputElement>(null);
  const [editMessage, setEditMessage] = useState("");
  useTodoDiagnostics(todos ?? empty);

  const handleToggle = useCallback(
    async (_id: number, todo: Todo) => {
      setEditMessage("");
      if ((await update({ ...todo, completed: !todo.completed })) && filter !== "all")
        inputRef.current?.focus();
    },
    [update, filter],
  );
  const handleDelete = useCallback(
    async (id: number) => {
      setEditMessage("");
      if (await remove(id)) inputRef.current?.focus();
    },
    [remove],
  );
  const handleEdit = useCallback(
    (todo: Todo) => {
      const value = window.prompt("修改任务", todo.text);
      if (value === null) return;
      const text = normalizeText(value);
      if (!text || text.length > 200) {
        setEditMessage("请输入 1 至 200 字的任务文字，且不要包含 script 标签。");
        return;
      }
      setEditMessage("");
      if (text !== todo.text) void update({ ...todo, text });
    },
    [update],
  );
  const handleClear = useCallback(async () => {
    if (await clear()) inputRef.current?.focus();
  }, [clear]);
  useEffect(() => {
    window.clearCompleted = handleClear;
    return () => {
      if (window.clearCompleted === handleClear) delete window.clearCompleted;
    };
  }, [handleClear]);
  return (
    <div className="todo-app" data-theme={theme}>
      <ThemeToolbar />
      <TodoForm
        inputRef={inputRef}
        onAdd={add}
        submitting={pending.has("add") || pending.has("clear")}
      />
      <div className="todo-filters" role="group" aria-label="筛选待办事项">
        {filters.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            data-filter={value}
            aria-pressed={filter === value}
            onClick={() => setParams(value === "all" ? {} : { filter: value })}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          disabled={pending.size > 0}
          onClick={handleClear}
          className="clear-done"
        >
          清空已完成
        </button>
      </div>
      <Summary stats={stats} />
      {editMessage && <p role="alert">{editMessage}</p>}
      {writeError && <p role="alert">{writeError}</p>}
      {loading && <p role="status">正在加载任务…</p>}
      {error && (
        <p role="alert">
          {saved ? "写入成功，列表刷新失败。" : "任务加载失败。"}
          {error}{" "}
          <button className="plain" onClick={retry}>
            重试列表
          </button>
        </p>
      )}
      {todos && !error && (
        <TodoList
          todos={todos}
          pending={pending}
          onToggle={handleToggle}
          onDelete={handleDelete}
          onEdit={handleEdit}
        />
      )}
      <p className="api-note">{apiNote}</p>
    </div>
  );
}
