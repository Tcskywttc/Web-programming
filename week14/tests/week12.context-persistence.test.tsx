// W12：Codex 辅助新增，验证用户可见行为与存储边界。
import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import TodoApp from "../src/components/TodoApp";
import { ThemeProvider, useTheme } from "../src/context/ThemeContext";
import RepairedTodoApp, { loadTodos } from "../evidence/week12/task3/ai-repair";

const sample = [{ id: 1, text: "测试任务", completed: false }];
beforeEach(() => {
  localStorage.clear();
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function setup() {
  return render(
    <StrictMode>
      <TodoApp />
    </StrictMode>,
  );
}

test("多组件同步主题，切换不改变输入、任务、筛选和存储", () => {
  localStorage.setItem("todos", JSON.stringify(sample));
  const view = setup();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "未提交文字" } });
  const save = vi.spyOn(Storage.prototype, "setItem");
  fireEvent.click(screen.getByRole("button", { name: "切换为深色" }));
  for (const selector of [".todo-app", "form", ".todo-item"]) {
    expect(view.container.querySelector(selector)?.getAttribute("data-theme")).toBe(
      "dark",
    );
  }
  expect(screen.getByText("深色模式")).toBeTruthy();
  expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("未提交文字");
  expect(screen.getByRole("button", { name: "全部" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
  expect(window.getTodos?.()).toEqual(sample);
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "切换为浅色" }));
  expect(view.container.querySelector(".todo-item")?.getAttribute("data-theme")).toBe(
    "light",
  );
});

test("Context 消费最近 Provider，嵌套 Provider 的主题独立", () => {
  function Consumer({ name }: { name: string }) {
    const { theme, setTheme } = useTheme();
    return (
      <button onClick={() => setTheme("dark")}>
        {name}:{theme}
      </button>
    );
  }
  render(
    <ThemeProvider>
      <Consumer name="外层" />
      <ThemeProvider>
        <Consumer name="内层" />
      </ThemeProvider>
    </ThemeProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "外层:light" }));
  expect(screen.getByRole("button", { name: "外层:dark" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "内层:light" })).toBeTruthy();
});

test("教师 todos 样例在 StrictMode 首次加载不写空数组，修改后重新挂载可恢复", () => {
  localStorage.setItem("todos", JSON.stringify(sample));
  const save = vi.spyOn(Storage.prototype, "setItem");
  const view = setup();
  expect(screen.getByRole("button", { name: "测试任务" })).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "测试任务" }));
  expect(JSON.parse(localStorage.getItem("todos") ?? "null")).toEqual([
    { ...sample[0], completed: true },
  ]);
  view.unmount();
  setup();
  expect(
    screen.getByRole("button", { name: "测试任务" }).getAttribute("aria-pressed"),
  ).toBe("true");
});

test.each(["{broken", "null", "{}", '"string"', '[{"id":1}]'])(
  "非法存储 %s 不崩溃，正式版本保留原文",
  (raw) => {
    localStorage.setItem("todos", raw);
    setup();
    expect(window.getTodos?.()).toEqual([]);
    expect(screen.getByText(/无法恢复已存任务/)).toBeTruthy();
    expect(localStorage.getItem("todos")).toBe(raw);
    fireEvent.click(screen.getByRole("button", { name: "切换为深色" }));
    expect(localStorage.getItem("todos")).toBe(raw);
  },
);

test("读取存储抛错仍显示可操作页面", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("denied");
  });
  setup();
  expect(screen.getByText(/无法恢复已存任务/)).toBeTruthy();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "内存任务" } });
  fireEvent.click(screen.getByRole("button", { name: "添加" }));
  expect(window.getTodos?.()[0].text).toBe("内存任务");
});

test("独立修复稿惰性初始化：StrictMode 每次写入都保留预存任务", () => {
  localStorage.setItem("todos", JSON.stringify(sample));
  const save = vi.spyOn(Storage.prototype, "setItem");
  render(
    <StrictMode>
      <RepairedTodoApp />
    </StrictMode>,
  );
  expect(screen.getByText("测试任务")).toBeTruthy();
  expect(save.mock.calls.length).toBeGreaterThan(0);
  for (const [key, value] of save.mock.calls) {
    expect(key).toBe("todos");
    expect(JSON.parse(value)).toEqual(sample);
  }
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "第二项" } });
  fireEvent.click(screen.getByRole("button", { name: "添加" }));
  expect(JSON.parse(localStorage.getItem("todos") ?? "null")).toHaveLength(2);
});

test("独立修复稿读取防护，写入失败时任务仍可见且提示错误", () => {
  for (const raw of ["{broken", "null", "{}", '[{"id":1}]']) {
    localStorage.setItem("todos", raw);
    expect(loadTodos()).toEqual([]);
  }
  localStorage.setItem("todos", JSON.stringify(sample));
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("quota");
  });
  render(
    <StrictMode>
      <RepairedTodoApp />
    </StrictMode>,
  );
  expect(screen.getByText("测试任务")).toBeTruthy();
  expect(screen.getByRole("status").textContent).toMatch(/无法保存/);
});
