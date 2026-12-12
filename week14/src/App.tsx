import { useEffect } from "react";
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import HomePage from "./pages/HomePage";
import ArchivePage from "./pages/ArchivePage";
import TodoPage from "./pages/TodoPage";
import NotFoundPage from "./pages/NotFoundPage";

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ThemeProvider>
        <AppLayout />
      </ThemeProvider>
    </BrowserRouter>
  );
}

function AppLayout() {
  const { theme } = useTheme();
  const { pathname, hash } = useLocation();
  useEffect(() => {
    document.title = `${pathname === "/" ? "首页" : pathname === "/todos" ? "待办事项" : pathname === "/archive" ? "归档演示" : "404"} · Tcskywttc`;
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div id="top" className="app-shell" data-theme={theme}>
      <header className="site-header">
        <p>
          <Link to="/">Tcskywttc</Link>
        </p>
        <nav className="primary-nav" aria-label="主导航">
          <ul>
            <li>
              <NavLink to="/" end>
                首页
              </NavLink>
            </li>
            <li>
              <NavLink to="/todos">待办事项</NavLink>
            </li>
            <li>
              <NavLink to="/archive">归档演示</NavLink>
            </li>
          </ul>
        </nav>
      </header>
      <main id="main-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/todos"
            element={
              <section id="todo" className="todo">
                <h1>待办事项</h1>
                <TodoPage />
              </section>
            }
          />
          <Route path="/archive" element={<ArchivePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <aside className="quick-actions">
        <nav aria-label="快捷操作">
          <ul>
            <li>
              <a href="https://github.com/Tcskywttc">GitHub</a>
            </li>
            <li>
              <a href="mailto:2464918278@qq.com">Email</a>
            </li>
            <li>
              <a href="/assets/resume.pdf">公开简历</a>
            </li>
            <li>
              <Link to={`${pathname}#top`}>返回顶部</Link>
            </li>
          </ul>
        </nav>
      </aside>
      <footer className="site-footer">
        <p>© 2026 廖子豪 · Tcskywttc</p>
      </footer>
    </div>
  );
}
