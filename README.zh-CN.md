# dsh-plugins-search（DSH 插件搜索）

跨 profile 搜索已安装的 DSH 插件，支持谷歌式查询语法——以 DSH 工具形式提供给模型调用。

## 特性

- **跨 profile 搜索** —— 一次扫描 `$DSH_HOME/profiles` 下所有 profile 的 `package.json`（bundles + dependencies），也可限定单个 profile；
- **谷歌式查询语法**：
  | 示例 | 含义 |
  |---|---|
  | `logger` | 裸词，匹配 id / name / profile |
  | `name:web` | 字段限定（name / id / profile / source / vendor） |
  | `-bundle` | 排除匹配 |
  | `"a b"` | 精确短语 |
- **官方/社区分类** —— `@deepseek-ai/*` 与 `@dsh-external/*` scope 自动标记为 `official`，其余为 `community`；一键过滤官方插件（`vendor:community` 或 `-vendor:official`）；
- **零运行时依赖** —— 只读纯 `package.json`，无 YAML 解析、无网络请求。

## 安装

在 profile 的 `cordis.yml` 层级栈中追加：

```yaml
- id: plugins-search
  name: dsh-plugins-search
```

或作为 bundle 依赖安装（`package.json` 已声明 `dsh.bundle.patch`），随后重启 DSH。

## 使用

模型调用 `plugins_search` 工具，参数：

- `query`（必填）—— 谷歌式查询，如 `profile:web vendor:community`、`-bundle tool-json`、`"session-query"`；
- `profile`（可选）—— 限定单个 profile 名。

示例输出：

```
匹配 3 个插件
[web] @linxin666/dsh-web-ui-all (bundle, community) v0.1.14
[web] @nanmicoder/dsh-agent-teams (bundle, community) v0.1.1
[web] dsh-context-doctor (bundle, community) v0.5.0
```

## 协议合规

严格对齐官方 DSH 插件协议（参照 `@deepseek-ai/dsh-tool-*`）：

- `main` → 编译产物 `lib/index.js`；`type: "module"`；
- `peerDependencies`：`@deepseek-ai/dsh-invariants`、`@deepseek-ai/dsh-tools`、`@deepseek-ai/cordis`；
- `dsh.bundle.patch` → `./cordis.patch.yml`，内含 `- insert:` 层级条目；
- 通过 `ctx.tools.register(defineTool({...}))` 注册工具，`export const inject = ['tools']`；
- `exports` 映射含 `.` / `./cordis.patch.yml` / `./package.json`；`files` 白名单随包发布。

## 开发

```bash
npm install
npm run typecheck   # tsc --noEmit
npm run build       # tsc → lib/
```

非默认目录时可设置 `DSH_HOME` 指向自定义 harness 根目录（默认 `~/.dsh`）。

## 许可证

MIT
