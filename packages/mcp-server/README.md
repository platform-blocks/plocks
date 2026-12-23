# @plocks/mcp-server

A [Model Context Protocol](https://modelcontextprotocol.io) server that gives coding agents the [plocks](https://plocks.dev) documentation: every component and chart with its props, every hook with its signature, the source of every documented example, and the setup, theming and conventions guides.

The docs are bundled into the package as a snapshot taken at release time. The server reads nothing else: no network access, no API key, and no copy of the library on disk. It covers `@plocks/ui` and the packages installed alongside it: `charts`, `dates`, `schedule`, `code`, `media`, `carousel`, `spotlight`, `brands`, `qrcode` and `emoji-picker`.

## Install

The server speaks MCP over stdio and is started by your MCP client. It needs Node.js 18 or newer.

### Claude Code

```bash
claude mcp add plocks -- npx -y @plocks/mcp-server
```

Add `--scope project` to write it to the repo's `.mcp.json` and share it with your team.

### Cursor, Claude Desktop, Windsurf

These read the same `mcpServers` shape. Add the entry to `.cursor/mcp.json` (Cursor), `claude_desktop_config.json` (Claude Desktop) or `~/.codeium/windsurf/mcp_config.json` (Windsurf):

```json
{
  "mcpServers": {
    "plocks": {
      "command": "npx",
      "args": ["-y", "@plocks/mcp-server"]
    }
  }
}
```

### VS Code

VS Code uses a `servers` key, in `.vscode/mcp.json`:

```json
{
  "servers": {
    "plocks": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@plocks/mcp-server"]
    }
  }
}
```

### Pinning a version

The snapshot matches the plocks release with the same version number. To keep the docs in step with the version your app installs, pin it: `npx -y @plocks/mcp-server@0.5.0`.

## Tools

All tools are read-only and return Markdown.

| Tool | Arguments | Returns |
| --- | --- | --- |
| `list_components` | `package?`, `category?` | Every component name grouped by package. With a filter, one line of description each. |
| `list_hooks` | `category?` | Every hook name grouped by category. With a filter, one line of description each. |
| `get_component` | `name`, `include_inherited?`, `prop?` | Description, package, import line, the release that added it, category, props with type, default and description, related hooks, supporting types, and the ids of its demos. |
| `get_hook` | `name` | Description, import line, the signature with its option and return types, and the ids of its demos. |
| `get_demo` | `id`, or `component` + `demo?` | The source of one example, a complete module, with any fixture files it imports. With only `component`, the list of its demos. |
| `search_docs` | `query`, `type?`, `limit?` | Ranked components, hooks, demos and guides, matched on names, tags, descriptions and prop names. |
| `get_guide` | `topic?` | A guide: `getting-started`, `theming`, `shared-props`, `icons`, `accessibility`, `localization`, `conventions`, `contributing`, `faq`, or the release notes (`changelog`). With no topic, the list. |

Names are matched case-insensitively, and a subcomponent such as `AppShellHeader` resolves to its parent's page. An unknown name answers with the closest matches.

`get_component` lists a component's own props in full and names the props it shares with most other components (spacing, sizing, visibility and so on) by the interface they come from. Pass `include_inherited: true` to list those in full, or `prop` for one prop with its whole description.

## Resources

| URI | Content |
| --- | --- |
| `plocks://catalog` | Every component, hook and guide by name, with package versions. |
| `plocks://guides/{id}` | One guide, for example `plocks://guides/theming`. |
| `plocks://components/{name}` | The same page `get_component` returns. |
| `plocks://hooks/{name}` | The same page `get_hook` returns. |

## Related

- [plocks.dev/llms.txt](https://plocks.dev/llms.txt): the same documentation as plain Markdown files, for tools that fetch URLs.
- [platform-blocks/skills](https://github.com/platform-blocks/skills): agent skills for common plocks tasks.

## Development

```bash
npm run build      # dist/index.js and dist/data.json
npm run typecheck
npm test
```

`build.mjs` reads the output of the docs generators under `apps/docs` and writes the snapshot. That output is not committed, so the build runs `npm run demos:generate` and `npm run llms:generate` at the repo root when it is missing or stale. The tests build from a small fixture in `src/__fixtures__` and do not need the generators.

To try a local build in a client, point it at the file: `claude mcp add plocks-dev -- node /absolute/path/to/packages/mcp-server/dist/index.js`.

## License

MIT
