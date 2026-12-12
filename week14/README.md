# Week 14：自定义 Hook 与渲染优化

## 运行

Node.js 版本须符合 `package.json` 中的 `engines`。

```sh
cd week14
npm ci
npm run dev
```

开发地址为 http://127.0.0.1:8014/ 。

## 验证与构建

```sh
npm run typecheck
npm test
npm run lint
npm run lint:task3
npm run format:check
npm run build
npm run preview
```

生产预览地址为 http://127.0.0.1:8114/ 。修改代码后需重新构建。
测试保留历史回归，并增加 Hook 状态隔离验证，共8个文件、46条用例。
`evidence/` 中的两个 TSX 文件是历史测试直接引用的修复代码。

## 本周实现

- `/` 为作品集，`/todos` 为待办页，`/archive` 为独立内存演示页，其他路径显示404。
- `useTodos` 复用函数式增删改、完成与清空操作，每次调用建立独立状态；持久化由 TodoPage 组合原有 Hook 完成。
- ArchivePage 不读写 Todo 存储，离页或刷新即清空，不承担真实归档功能。
- `memo(TodoItem)`、Hook 内 `useCallback` 和页面 `useMemo` 减少无关列表项渲染，保留筛选、主题、编辑、键盘与持久化行为。
- 开发控制台的 `[render TodoItem]` 表示函数调用；StrictMode 可产生重复日志，不能据此直接推算生产性能。输入状态原本在 TodoForm 内，纯输入不会触发列表项渲染。

本目录可独立安装、测试和构建。截图、协作日志及本地优化前复现工具单独留存。
