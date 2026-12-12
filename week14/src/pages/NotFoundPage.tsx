import { Link, useLocation } from "react-router-dom";

export default function NotFoundPage() {
  const { pathname } = useLocation();
  return (
    <section className="not-found">
      <p className="error-code">404</p>
      <h1>页面未找到</h1>
      <p>
        没有与 <code>{pathname}</code> 对应的页面。
      </p>
      <div className="route-actions">
        <Link to="/">返回首页</Link>
        <Link to="/todos">查看待办事项</Link>
      </div>
    </section>
  );
}
