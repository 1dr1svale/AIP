# Simple AIP Project Setup

Use this lightweight path when you want language-aware programming guidance in an existing coding agent, without cloning the repository or installing the full plugin/hook system.

## Requirements

- Node.js 18 or newer with npm/npx (a maintained Node LTS is recommended).
- An existing OpenCode, Codex, Claude Code or Cursor installation, already connected to your chosen model.
- Network access for the first package download. No Git, Bun, compiler or Python installation is required for setup itself.

This setup installs instructions, not a model or a coding-agent runtime. It does not configure API keys, add hooks, run project scripts or download language tools.

## One-command setup

Open a terminal **inside the project you want to work on**, then copy this command. It works in Bash, PowerShell and Command Prompt when Node/npm are on PATH:

```bash
npx --yes https://github.com/idrisvale-dev/AIP/releases/download/project-setup-v0.1.0/aip-project-setup-0.1.0.tgz
```

The pinned archive is an official GitHub Release artifact, not a claim that a new npm registry version has been published. It defaults to **OpenCode**, detects source languages and installs only common rules plus relevant language rules and skills.

A project with no recognizable source gets generic programming guidance. Re-run setup after adding source files. Large scans are bounded (20,000 entries, 12 directory levels); a warning tells you to select languages explicitly if the scan is truncated. Symlinks and common dependency/build directories are skipped. Detection is heuristic, not a compiler: Rojo files suggest Luau but do not prove every `.lua` file is Luau.

For a specific stack:

```bash
npx --yes https://github.com/idrisvale-dev/AIP/releases/download/project-setup-v0.1.0/aip-project-setup-0.1.0.tgz --languages lua,luau,javascript
```

For another coding agent, append **one** option:

```text
--target codex
--target claude
--target cursor
```

Reopen your agent in the project after setup. Ask it to read `.aip/PROGRAMMING.md` and follow the relevant language guidance.

## Supported languages

Lua, Luau/Roblox, JavaScript, TypeScript, Python, Go, Rust, C/C++, C#, Java, Kotlin, PHP, Ruby, Swift and Dart/Flutter. Common aliases include `js`, `ts`, `golang`, `roblox`, `c++` and `c#`.

- Lua: version/host compatibility, table semantics, modules, errors and resource safety.
- Luau: strict typing, standalone vs Roblox APIs, server-authoritative remotes, DataStore handling and lifecycle cleanup.
- JavaScript: runtime/module detection, async correctness, cancellation, input validation and focused tests.
- Other languages reuse AIP's existing language rules and relevant skills where available.

Guidance can improve the agent's workflow; it does not retrain its model or establish a measured accuracy improvement. Checks still require the actual project tools. Roblox engine behavior must be verified with the project's Studio/integration tooling, not just a standalone Luau CLI.

## Existing AIP CLI or source checkout

The full updated AIP CLI also exposes this path:

```bash
aip init
aip init --languages lua,luau,javascript --target opencode
aip languages
```

From a source checkout, no dependency install is needed for the lightweight command:

```bash
node scripts/init.js
node scripts/init.js --dry-run --json
node scripts/init.js --report
```

An older npm-installed AIP may not have `init` yet; use the pinned GitHub Release command above. The full Claude plugin installer remains `aip setup`; `aip init` does not replace it or imply full plugin feature parity. If your project already loads the full AIP rules/skills, the lightweight layer is optional and may duplicate guidance, so preview it first.

## Files and safety

| Target | Project instruction entrypoint |
| --- | --- |
| OpenCode (default) | `AGENTS.md` |
| Codex | `AGENTS.md` |
| Claude Code | `CLAUDE.md` |
| Cursor | `.cursor/rules/aip-languages.mdc` (`alwaysApply: true`) |

Guides are copied into `.aip/`; a hash ledger at `.aip/project-state.json` records owned files. Only a marked instruction block is added or updated. Text outside the block, model/provider config, secrets and unrelated files are preserved. A locally edited owned guide causes setup/uninstall to stop rather than overwrite it. Save custom guidance in a separate unowned file. Re-runs remove obsolete, unchanged owned guides, not arbitrary `.aip/` content.

Use `--dry-run` to preview, `--json` for machine-readable results, `--list` to list profiles, `--dir <path>` to select a project, or `--report` to detect languages and suggest verification commands **without executing them**.

## Remove the lightweight setup

Use the same pinned package with `--uninstall` (and your target if not OpenCode):

```bash
npx --yes https://github.com/idrisvale-dev/AIP/releases/download/project-setup-v0.1.0/aip-project-setup-0.1.0.tgz --uninstall
```

This removes unchanged owned guides and the marked instruction block, preserving user text and unowned files. Empty directories may remain. To switch instruction targets, uninstall the previous target first. This is separate from full-plugin `aip uninstall` and does not remove the coding-agent runtime.

## Troubleshooting

- `npx` not found: install a maintained Node.js LTS, reopen the terminal, then check `node --version` and `npm --version`.
- Archive download fails: check access to `github.com` and GitHub release assets. Do not disable TLS verification or use an unofficial mirror.
- Unexpected languages: pass `--languages` explicitly; detection cannot identify every embedded runtime or dialect.
- Locally edited managed file: move your edits to a separate custom guide before retrying. There is deliberately no force-overwrite flag.
- Agent is unavailable or reports a missing model: configure that agent/provider separately; AIP project setup does not supply inference.

## Validation scope

The initializer is tested on Linux with Node 18 and Node 20, including all four target file layouts, preserved instructions, repeated installs, conflict/symlink protection and uninstall. The exact release archive is smoke-tested through npm/npx. Native Windows, macOS and live Roblox Studio behavior are not validated in this environment.

## Build the archive locally

Maintainers can run `node scripts/build-project-setup.js /path/to/output`. The build stages only the dependency-free initializer, supported rules/skills, this guide and the MIT/third-party notices. It does not bundle the vendored OpenCode runtime, media, translated docs, history or the full plugin runtime.
