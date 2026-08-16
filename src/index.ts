/**
 * dsh-plugins-search — DSH 插件搜索工具。
 *
 * 注册 `plugins_search` 工具：跨 profile 搜索已安装插件，
 * 支持谷歌式查询语法（裸词 / name: / id: / profile: / source: / vendor: / -排除）。
 *
 * 接入方式：在 cordis.yml 追加：
 *   - id: plugins-search
 *     name: dsh-plugins-search
 */

import type { Context } from "@deepseek-ai/cordis";
import { defineTool } from "@deepseek-ai/dsh-tools";
import { searchPlugins } from "./search.ts";

export const name = "dsh-plugins-search";
export const inject = ["tools"];

export function apply(ctx: Context): void {
  ctx.tools.register(
    defineTool({
      name: "plugins_search",
      description:
        "Search installed DSH plugins across profiles (or a single profile) " +
        "using Google-style query syntax. Supported fields: name:, id:, profile:, " +
        "source: (bundle|dep), vendor: (official|community); prefix - to exclude, " +
        "wrap in double quotes for exact phrase. Bare words match id/name/profile. " +
        "Returns the matching plugin list with source and vendor per profile.",
      parameters: {
        query: {
          type: "string",
          required: true,
          description:
            'Search query, e.g. "logger", "profile:web vendor:community", "-bundle tool-json"',
        },
        profile: {
          type: "string",
          description: "Restrict search to one profile name; omit to search all profiles",
        },
      },
      output: {
        schema: { type: "string" },
        render: (_args, value) => [{ type: "text", text: String(value) }],
      },
      execute: (args) => {
        const { total, items } = searchPlugins(String(args.query ?? ""), args.profile ? String(args.profile) : undefined);
        const lines = [`匹配 ${total} 个插件`];
        for (const it of items) {
          const ver = it.declaredVersion && it.declaredVersion !== "*" ? ` v${it.declaredVersion}` : "";
          lines.push(`[${it.profile}] ${it.id} (${it.source}, ${it.vendor})${ver}`);
        }
        return Promise.resolve(lines.join("\n"));
      },
      timeoutMs: 3000,
    }),
  );
}
