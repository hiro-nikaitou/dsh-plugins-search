/**
 * dsh-plugins-search 搜索核心（从 SUPER_DSH_PLUGIN 管理器抽取精简）：
 * 只读 $DSH_HOME/profiles 下各 profile 目录的 package.json（bundles/dependencies 声明），
 * 支持谷歌式查询语法：裸词 + name:/id:/profile:/source:/vendor: 字段限定 + -排除。
 * 不依赖 js-yaml（不解析 cordis.patch.yml 的 disabled/config 状态）。
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

export interface SearchResult {
  id: string;
  name: string;
  source: "bundle" | "dep";
  vendor: "official" | "community";
  profile: string;
  declaredVersion: string;
}

export interface SearchSummary {
  total: number;
  items: SearchResult[];
}

const OFFICIAL_SCOPES = ["@deepseek-ai", "@dsh-external"];

export function dshHome(): string {
  return process.env.DSH_HOME ?? join(homedir(), ".dsh");
}

export function listProfiles(): string[] {
  const root = join(dshHome(), "profiles");
  try {
    if (!existsSync(root)) return [];
    return readdirSync(root, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
  } catch {
    return [];
  }
}

function readJsonSafe<T>(file: string): T | null {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

interface ProfilePkg {
  dsh?: { profile?: { bundles?: string[] } };
  dependencies?: Record<string, string>;
}

const vendorOf = (id: string): SearchResult["vendor"] =>
  OFFICIAL_SCOPES.some((s) => id === s || id.startsWith(`${s}/`)) ? "official" : "community";

const mk = (profile: string, id: string, source: SearchResult["source"], declaredVersion: string): SearchResult => ({
  id,
  name: id,
  source,
  vendor: vendorOf(id),
  profile,
  declaredVersion,
});

/** 搜索已安装插件（跨 profile 或限定单个）。 */
export function searchPlugins(query: string, profile?: string): SearchSummary {
  const profiles = profile ? (listProfiles().includes(profile) ? [profile] : []) : listProfiles();
  const items: SearchResult[] = [];
  for (const p of profiles) {
    const dir = join(dshHome(), "profiles", p);
    const pkg = readJsonSafe<ProfilePkg>(join(dir, "package.json"));
    if (!pkg) continue;
    for (const b of pkg.dsh?.profile?.bundles ?? []) items.push(mk(p, b, "bundle", "*"));
    for (const [name, v] of Object.entries(pkg.dependencies ?? {})) items.push(mk(p, name, "dep", v));
  }
  const needle = query.trim();
  const filtered = needle ? items.filter((it) => matchQuery(it, needle)) : items;
  return { total: filtered.length, items: filtered };
}

// ── 查询语法（精简版：字段限定 + 排除 + 精确短语）────────────────────────

interface Token {
  field?: string;
  value: string;
  negated: boolean;
}

const WORD_RE = /("[^"]*"|[^\s"]+)/g;

function tokenize(text: string): Token[] {
  const words = (text.match(WORD_RE) ?? []).map((w) => w.trim()).filter(Boolean);
  return words.map((w) => {
    let negated = false;
    if (w.startsWith("-") && w.length > 1) {
      negated = true;
      w = w.slice(1);
    }
    if (w.startsWith('"') && w.endsWith('"') && w.length >= 2) w = w.slice(1, -1);
    let field: string | undefined;
    let value = w;
    const colon = w.indexOf(":");
    if (colon > 0) {
      const k = w.slice(0, colon).toLowerCase();
      if (/^[a-z][a-z0-9]*$/.test(k)) {
        field = k;
        value = w.slice(colon + 1);
      }
    }
    return { field, value: value.toLowerCase(), negated };
  });
}

function matchQuery(item: SearchResult, text: string): boolean {
  const tokens = tokenize(text);
  return tokens.every((t) => {
    const hit = matchToken(item, t);
    return t.negated ? !hit : hit;
  });
}

function matchToken(item: SearchResult, t: Token): boolean {
  const v = t.value;
  switch (t.field) {
    case "name":
      return item.name.toLowerCase().includes(v);
    case "id":
      return item.id.toLowerCase().includes(v);
    case "profile":
      return item.profile === v;
    case "source":
      return item.source === v;
    case "vendor":
      return item.vendor === v;
    default:
      // 裸词：匹配 id/name/profile；未知字段退化为裸词
      return (
        item.id.toLowerCase().includes(v) ||
        item.name.toLowerCase().includes(v) ||
        item.profile.toLowerCase().includes(v)
      );
  }
}
