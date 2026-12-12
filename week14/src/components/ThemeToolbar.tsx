import { useTheme } from "../context/ThemeContext";

export default function ThemeToolbar() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="theme-toolbar">
      <div>
        <p className="todo-eyebrow">我的待办</p>
        <p className="theme-label">{theme === "light" ? "浅色模式" : "深色模式"}</p>
      </div>
      <button
        className="theme-switch"
        type="button"
        aria-pressed={theme === "dark"}
        onClick={() => setTheme((previous) => (previous === "light" ? "dark" : "light"))}
      >
        切换为{theme === "light" ? "深色" : "浅色"}
      </button>
    </div>
  );
}
