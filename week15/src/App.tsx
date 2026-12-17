import { useEffect } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { ThemeProvider, useTheme } from "./context/ThemeContext";

import ArchivePage from "./pages/ArchivePage";
import TodoPage from "./pages/TodoPage";
import NotFoundPage from "./pages/NotFoundPage";

export default function App() {
  return (
    <BrowserRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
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
    document.title = `${pathname === "/" ? "首页" : pathname === "/todos" ? "待办事项" : pathname === "/archive" ? "归档演示" : "404"} · Tcskywttc's Todo`;
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div id="top" className="app-shell" data-theme={theme}>
      <header className="site-header">
        <p>
          <Link to="/todos">Tcskywttc's Todo</Link>
        </p>
        <nav className="primary-nav" aria-label="主导航">
          <ul>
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
          <Route path="/" element={<Navigate to="/todos" replace />} />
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
    </div>
  );
}
