import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "../src/App";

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

test("切页卸载任务页后从存储恢复，公共 Provider 保持深色主题", () => {
  render(<App />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "路由测试" } });
  fireEvent.click(screen.getByRole("button", { name: "添加" }));
  fireEvent.click(screen.getByRole("button", { name: "路由测试" }));
  fireEvent.click(screen.getByRole("button", { name: "切换为深色" }));
  const saved = localStorage.getItem("todos");
  fireEvent.click(screen.getByRole("link", { name: "首页" }));
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(window.getTodos).toBeUndefined();
  expect(screen.getByRole("link", { name: "首页" }).getAttribute("aria-current")).toBe(
    "page",
  );
  expect(document.querySelector(".app-shell")?.getAttribute("data-theme")).toBe("dark");
  fireEvent.click(screen.getByRole("link", { name: "待办事项" }));
  expect(
    screen.getByRole("button", { name: "路由测试" }).getAttribute("aria-pressed"),
  ).toBe("true");
  expect(screen.getByRole("button", { name: "切换为浅色" })).toBeTruthy();
  expect(localStorage.getItem("todos")).toBe(saved);
  expect(screen.getByRole("link", { name: "首页" }).hasAttribute("aria-current")).toBe(
    false,
  );
});

test("未知深层路径渲染 404，可通过 Link 返回首页", () => {
  window.history.replaceState(null, "", "/unknown/deep/path");
  render(<App />);
  expect(screen.getByRole("heading", { name: "页面未找到" })).toBeTruthy();
  expect(screen.getByText("/unknown/deep/path")).toBeTruthy();
  fireEvent.click(screen.getByRole("link", { name: "返回首页" }));
  expect(window.location.pathname).toBe("/");
  expect(screen.getByRole("heading", { name: "廖子豪" })).toBeTruthy();
});

test("预存数据在路由重挂载时不写空数组，未提交输入按页面生命周期重置", () => {
  const raw = JSON.stringify([{ id: 7, text: "预存任务", completed: false }]);
  localStorage.setItem("todos", raw);
  const save = vi.spyOn(Storage.prototype, "setItem");
  render(<App />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "未提交草稿" } });
  fireEvent.click(screen.getByRole("link", { name: "首页" }));
  fireEvent.click(screen.getByRole("link", { name: "待办事项" }));
  expect(screen.getByRole("button", { name: "预存任务" })).toBeTruthy();
  expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("");
  expect(save).not.toHaveBeenCalled();
});

test("损坏存储经切页仍保留原文，操作可恢复", () => {
  localStorage.setItem("todos", "{broken");
  render(<App />);
  fireEvent.click(screen.getByRole("link", { name: "首页" }));
  fireEvent.click(screen.getByRole("link", { name: "待办事项" }));
  expect(localStorage.getItem("todos")).toBe("{broken");
  expect(screen.getByText(/无法恢复已存任务/)).toBeTruthy();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "恢复" } });
  fireEvent.click(screen.getByRole("button", { name: "添加" }));
  expect(JSON.parse(localStorage.getItem("todos") ?? "null")[0].text).toBe("恢复");
});

test("保存失败时说明切页和刷新风险，不承诺内存任务跨卸载保存", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("quota");
  });
  render(<App />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "内存任务" } });
  fireEvent.click(screen.getByRole("button", { name: "添加" }));
  expect(screen.getByText(/切换页面或刷新后可能丢失/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "内存任务" })).toBeTruthy();
});
