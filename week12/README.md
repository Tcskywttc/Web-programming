# W12：Context 主题与 useEffect 持久化

在 W11 React Todo 上增加低饱和度 light/dark 主题，保留添加、编辑、删除、完成切换、筛选、统计、输入法与键盘操作。主题仅覆盖 Todo 区域，刷新后恢复默认 light；本周不要求保存主题。

## 运行

使用现有锁文件安装，Node 要求见 package.json；本轮为 Node 26.0.0。

```sh
npm ci
npm run dev
```

打开 http://127.0.0.1:8012/#todo ，推荐 Chrome。8012 与 W11 的 8011 是不同源，localStorage 不互通。本周的键为 `todos`，值仍为 `{id, text, completed}[]`。不会自动迁移 W11 的数据。

## 主题结构

- `TodoApp` 包含 `ThemeProvider` 和实际内容组件 `TodoContent`。
- Provider 用 State 管理主题，经 Context 提供 theme/setTheme；useMemo 保持 value 引用稳定。
- TodoContent、ThemeToolbar、TodoForm、TodoItem 通过 useTheme（内部 useContext）读取主题。
- TodoList 继续只传任务与操作回调，不接收或转发 theme。
- CSS 使用暖灰白、炭灰、灰绿，组件的 data-theme 决定配色变量。

## 持久化

`useState(loadTodos)` 惰性读取恢复结果，初始化任务 State；`useTodoPersistence` 中只有一个存储写入 Effect，依赖 `[todos]`。保留 W11 的行为：初次挂载不写回，损坏原文在有效任务操作前保留；失败提示和重试逻辑也保留。主题、输入文字与筛选变化不会写入存储。

`storage.ts` 捕获读取和解析异常，并通过 Array.isArray、字段类型、合法文本、唯一安全整数 ID 校验外部数据。损坏时显示空列表和提示；有效添加后会尝试覆盖保存。写入失败不丢弃当前 UI，并在下一次有效任务修改时重试。

`evidence/week12/task3/ai-repair.tsx` 为独立修复稿。教师原始靶子与 Prompt 保存在本地协作材料和日志中，不随本次 GitHub 精简工程上传。独立稿采用课堂的直接写法：useState(loadTodos) 加单写入 Effect，合法预存数据不会先写空数组；非法数据回退空数组后会写回。正式工程多保留了损坏原文保护，不能把两者的异常数据策略混写。

## 验证

```sh
npm run test
npm run build
npm run lint:summary
npm run lint:task3
npm run format:check
```

本轮 6 个文件、35 条测试通过，包含 W11 原有 24 条与 W12 辅助新增 11 条。原有测试文件未改。构建/类型检查、格式检查、靶子 lint 通过；正式源码 11 个文件，ESLint 0 error、0 warning。Chrome 自动验证 13 项通过，覆盖主题、教师预存样例、刷新、编辑、删除、键盘和 375px 窄屏；浏览器没有捕获到运行错误。结果只对应实际场景，不表示穷尽所有输入。

详细运行输出、浏览器检查记录、截图指南和 Word 日志保留在本地交付目录，不包含在此精简工程中。`evidence/week11/task3/ai-repair.tsx` 用于保留 W11 既有测试；两份修复稿均是测试与检查脚本的依赖。

开发模式下可在控制台调用 `window.getTodos()` 或 `console.table(window.getTodos())` 读取提交后的 State 副本；`window.clearCompleted()` 保留清理入口，卸载清理绑定。生产版无 getTodos 调试接口。

本周代码、自动验证和人工截图已完成，最终审查处置由本人确认。仓库地址：https://github.com/Tcskywttc/Web-programming 。本目录为 W12 精简工程，仅包含运行、测试和检查所需的 34 个文件；不包含 Prompt、原始靶子、Word 日志、截图、依赖目录及构建产物。
