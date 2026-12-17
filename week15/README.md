# Week 15 · Todo 请求与部署

[线上待办页](https://tcskywttc-todo.sunset-angel-3916.chatgpt.site/todos) · [任务接口](https://tcskywttc-todo.sunset-angel-3916.chatgpt.site/api/todos)

## 本地运行

使用符合 package.json 中 engines 要求的 Node.js，例如 24.15.0 以上的 24.x。项目使用 Node 内置的 TypeScript 支持运行 Mock API。

```sh
cd week15
npm ci
npm run dev
```

打开 [待办页](http://127.0.0.1:8015/todos)。开发服务器将 /api 转发到本机 9015 端口。/archive 是独立的临时列表，离开页面后清空。

## 检查与生产预览

```sh
npm run lint
npm run typecheck
npm run build
npm run preview
```

[预览服务器](http://127.0.0.1:8115/todos) 同时提供网页和 [Mock API](http://127.0.0.1:8115/api/todos)。刷新 /todos 返回页面入口，找不到的接口或静态资源返回 404。开发与预览各用一份内存数据，重启服务恢复三条示例任务。

## 请求与部署

- GET /api/todos 支持 filter=all、active、done。列表和 GET /api/stats 可分别重试。快速切换筛选条件会取消旧请求。
- POST /api/todos 新建任务。PUT 和 DELETE 使用 /api/todos/:id，删除成功返回 204。相同任务的写入互斥。
- VITE_API_URL 默认为 /api，可在构建前指定其他兼容的 API 基址。线上演示使用同源 Worker 和 D1，按浏览器会话隔离任务。此目录包含本地运行所需的前端与 Node Mock。
