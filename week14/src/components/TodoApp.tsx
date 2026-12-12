import { ThemeProvider } from "../context/ThemeContext";
import TodoPage from "../pages/TodoPage";

// 兼容原有独立组件测试入口；正式路由使用同一份 TodoPage。
export default function TodoApp() {
  return (
    <ThemeProvider>
      <TodoPage />
    </ThemeProvider>
  );
}
