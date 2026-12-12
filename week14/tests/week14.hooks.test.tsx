import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useTodos } from "../src/hooks/useTodos";
import App from "../src/App";
import { ThemeProvider } from "../src/context/ThemeContext";
import TodoPage from "../src/pages/TodoPage";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/todos");
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test("两个存活 Hook 实例独立，同批连续操作不丢更新、不复用 ID", () => {
  const { result } = renderHook(() => ({ a: useTodos([]), b: useTodos([]) }));
  act(() => {
    result.current.a.addTodo("A");
    result.current.a.addTodo("C");
    result.current.b.addTodo("B");
  });
  expect(result.current.a.todos.map((t) => t.text)).toEqual(["A", "C"]);
  expect(new Set(result.current.a.todos.map((t) => t.id)).size).toBe(2);
  expect(result.current.b.todos.map((t) => t.text)).toEqual(["B"]);
  act(() => {
    result.current.a.toggleTodo(1);
    result.current.a.updateTodo(2, "C2");
    result.current.a.clearCompleted();
  });
  expect(result.current.a.todos).toEqual([{ id: 2, text: "C2", completed: false }]);
  act(() => result.current.a.removeTodo(2));
  expect(result.current.a.todos).toEqual([]);
  expect(result.current.b.todos.map((t) => t.text)).toEqual(["B"]);
});

test("初始引用不变，无效操作不触发写回，Hook 不访问存储", () => {
  const initial = [{ id: 7, text: "原任务", completed: false }];
  const get = vi.spyOn(Storage.prototype, "getItem");
  const set = vi.spyOn(Storage.prototype, "setItem");
  const { result } = renderHook(() => useTodos(initial));
  expect(result.current.todos).toBe(initial);
  act(() => {
    expect(result.current.addTodo("   ")).toBe(false);
    expect(result.current.addTodo("<script>x</script>")).toBe(false);
    result.current.toggleTodo(999);
    result.current.removeTodo(-1);
    result.current.updateTodo(7, "原任务");
    result.current.clearCompleted();
  });
  expect(result.current.todos).toBe(initial);
  expect(get).not.toHaveBeenCalled();
  expect(set).not.toHaveBeenCalled();
});

test("操作回调跨状态更新保持引用，仍读取最新数组", () => {
  const { result } = renderHook(() => useTodos([]));
  const before = result.current;
  act(() => {
    before.addTodo("A");
    before.addTodo("B");
  });
  for (const key of [
    "addTodo",
    "toggleTodo",
    "removeTodo",
    "updateTodo",
    "clearCompleted",
  ] as const)
    expect(result.current[key]).toBe(before[key]);
  act(() => {
    before.toggleTodo(1);
    before.removeTodo(2);
  });
  expect(result.current.todos).toEqual([{ id: 1, text: "A", completed: true }]);
});

function add(text: string) {
  fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "添加" }));
}

test("Todo A 与 Archive B 隔离，Archive 不读写 Todo 存储，离页重置", () => {
  render(<App />);
  add("任务 A");
  const saved = localStorage.getItem("todos");
  const get = vi.spyOn(Storage.prototype, "getItem");
  const set = vi.spyOn(Storage.prototype, "setItem");
  fireEvent.click(screen.getByRole("link", { name: "归档演示" }));
  expect(screen.queryByRole("button", { name: "任务 A" })).toBeNull();
  add("任务 B");
  fireEvent.click(screen.getByRole("button", { name: "任务 B" }));
  expect(
    screen.getByRole("button", { name: "任务 B" }).getAttribute("aria-pressed"),
  ).toBe("true");
  expect(get).not.toHaveBeenCalled();
  expect(set).not.toHaveBeenCalled();
  expect(window.getTodos).toBeUndefined();
  expect(window.clearCompleted).toBeUndefined();
  fireEvent.click(screen.getByRole("link", { name: "待办事项" }));
  expect(screen.getByRole("button", { name: "任务 A" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "任务 B" })).toBeNull();
  expect(localStorage.getItem("todos")).toBe(saved);
  fireEvent.click(screen.getByRole("link", { name: "归档演示" }));
  expect(screen.queryByRole("button", { name: "任务 B" })).toBeNull();
});

test("memo 跳过无关任务，主题变化仍更新所有消费 Context 的行", () => {
  localStorage.setItem(
    "todos",
    JSON.stringify([
      { id: 1, text: "A", completed: false },
      { id: 2, text: "B", completed: false },
    ]),
  );
  render(
    <ThemeProvider>
      <TodoPage />
    </ThemeProvider>,
  );
  const log = vi.mocked(console.log);
  const renders = () => log.mock.calls.filter((args) => args[0] === "[render TodoItem]");
  log.mockClear();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "draft" } });
  expect(renders()).toEqual([]);
  fireEvent.click(screen.getByRole("button", { name: "A" }));
  expect(renders().map((args) => args[1])).toEqual([1]);
  log.mockClear();
  fireEvent.click(screen.getByRole("button", { name: "切换为深色" }));
  expect(renders().map((args) => args[1])).toEqual([1, 2]);
  for (const row of document.querySelectorAll(".todo-item"))
    expect(row.getAttribute("data-theme")).toBe("dark");
});

test("切换筛选后稳定回调不捕获旧筛选，移出当前列表会归还输入焦点", () => {
  render(
    <ThemeProvider>
      <TodoPage />
    </ThemeProvider>,
  );
  add("A");
  add("B");
  fireEvent.click(screen.getByRole("button", { name: "未完成" }));
  const item = screen.getByRole("button", { name: "A" });
  item.focus();
  fireEvent.click(item);
  expect(screen.queryByRole("button", { name: "A" })).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
  fireEvent.click(screen.getByRole("button", { name: "已完成" }));
  fireEvent.click(screen.getByRole("button", { name: "A" }));
  expect(screen.queryByRole("button", { name: "A" })).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
});
