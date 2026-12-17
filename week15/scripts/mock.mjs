import { normalizeText } from "../src/todo.ts";

function send(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  let raw = "";
  req.setEncoding("utf8");
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 4096) throw Error("body too large");
  }
  return JSON.parse(raw);
}

// 一个本地服务进程共享一份演示数据。重启后回到初始状态。
export function createMock() {
  let tasks = [
    { id: 1, text: "核对接口返回的任务列表", completed: true },
    { id: 2, text: "测试断网后的重试按钮", completed: false },
    { id: 3, text: "记录本地构建和性能结果", completed: false },
  ];
  let next = 4;
  function read(res, url) {
    if (url.pathname === "/api/stats") {
      const total = tasks.length,
        completed = tasks.filter((t) => t.completed).length;
      return send(res, 200, { total, completed, active: total - completed });
    }
    const filter = url.searchParams.get("filter") ?? "all";
    if (!["all", "done", "active"].includes(filter))
      return send(res, 400, { error: "未知筛选" });
    return send(
      res,
      200,
      tasks.filter((t) => filter === "all" || t.completed === (filter === "done")),
    );
  }
  function replace(res, id, body, text) {
    const index = tasks.findIndex((t) => t.id === id);
    if (index < 0) return send(res, 404, { error: "任务不存在" });
    if (body.id !== id || typeof body.completed !== "boolean")
      return send(res, 400, { error: "请提交完整任务" });
    tasks[index] = { id, text, completed: body.completed };
    send(res, 200, tasks[index]);
  }
  async function write(req, res, id) {
    const body = await readBody(req);
    const text = normalizeText(body?.text);
    if (!text || text.length > 200)
      return send(res, 200, { success: false, message: "请输入 1 至 200 字的合法任务" });
    if (id) return replace(res, id, body, text);
    if (tasks.length >= 100)
      return send(res, 200, { success: false, message: "演示任务已达 100 条上限" });
    const todo = { id: next++, text, completed: false };
    tasks.push(todo);
    send(res, 201, todo);
  }
  function isWrite(method, path, id) {
    return (method === "POST" && path === "/api/todos") || (method === "PUT" && id);
  }
  return async (req, res, url) => {
    const path = url.pathname;
    const id = Number(/^\/api\/todos\/([1-9]\d*)$/.exec(path)?.[1]);
    if (req.method === "GET" && ["/api/todos", "/api/stats"].includes(path))
      return read(res, url);
    if (req.method === "DELETE" && id) {
      if (!tasks.some((t) => t.id === id)) return send(res, 404, { error: "任务不存在" });
      tasks = tasks.filter((t) => t.id !== id);
      return send(res, 204);
    }
    if (isWrite(req.method, path, id)) {
      if (!req.headers["content-type"]?.startsWith("application/json"))
        return send(res, 415, { error: "需要 JSON" });
      try {
        return await write(req, res, id);
      } catch {
        return send(res, 400, { error: "无效请求体" });
      }
    }
    send(res, 404, { error: "接口不存在" });
  };
}
