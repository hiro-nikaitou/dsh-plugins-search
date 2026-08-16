# dsh-plugins-search

Search installed DSH plugins across profiles with Google-style query syntax — as a DSH tool for the model.

## Features

- **Cross-profile search** — scans `$DSH_HOME/profiles/*/package.json` (bundles + dependencies) of every profile at once, or a single profile.
- **Google-style query syntax**:
  | Example | Meaning |
  |---|---|
  | `logger` | bare word, matches id / name / profile |
  | `name:web` | field-scoped match (name / id / profile / source / vendor) |
  | `-bundle` | exclude matches |
  | `"a b"` | exact phrase |
- **Vendor classification** — `@deepseek-ai/*` and `@dsh-external/*` scopes are flagged `official`; everything else is `community`, so you can filter out official plugins instantly (`vendor:community` or `-vendor:official`).
- **Zero runtime deps** — reads plain `package.json` only; no YAML parsing, no network.

## Install

Add to your profile's `cordis.yml` layer stack:

```yaml
- id: plugins-search
  name: dsh-plugins-search
```

Or install as a bundle dependency (`dsh.bundle.patch` is declared in `package.json`), then restart DSH.

## Usage

The model calls the `plugins_search` tool with:

- `query` (required) — Google-style query, e.g. `profile:web vendor:community`, `-bundle tool-json`, `"session-query"`.
- `profile` (optional) — restrict to one profile name.

Example result:

```
匹配 3 个插件
[web] @linxin666/dsh-web-ui-all (bundle, community) v0.1.14
[web] @nanmicoder/dsh-agent-teams (bundle, community) v0.1.1
[web] dsh-context-doctor (bundle, community) v0.5.0
```

## Protocol compliance

Follows the official DSH plugin protocol (mirrors `@deepseek-ai/dsh-tool-*`):

- `main` → compiled `lib/index.js`; `type: "module"`
- `peerDependencies`: `@deepseek-ai/dsh-invariants`, `@deepseek-ai/dsh-tools`, `@deepseek-ai/cordis`
- `dsh.bundle.patch` → `./cordis.patch.yml` with a `- insert:` layer entry
- Tool registered via `ctx.tools.register(defineTool({...}))` with `export const inject = ['tools']`
- `exports` map includes `.` / `./cordis.patch.yml` / `./package.json`; `files` whitelist for publishing

## Development

```bash
npm install
npm run typecheck   # tsc --noEmit
npm run build       # tsc → lib/
```

Set `DSH_HOME` to a custom harness home if not using the default `~/.dsh`.

## License

MIT
