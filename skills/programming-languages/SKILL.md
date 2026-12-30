---
name: programming-languages
description: Detect the actual language, dialect, runtime and toolchain before implementing, debugging or reviewing a polyglot project. Route Lua, Luau, JavaScript, TypeScript and other languages to relevant rules and verify with project-native tools.
metadata:
  origin: AIP
---

# Language-Aware Programming

## When to Activate

Use before implementing or reviewing code, especially when a repository mixes languages.

## Understand Before Editing

1. Read the nearest project instructions, manifests, lockfiles, compiler settings and tests.
2. Identify the runtime and version, not just the extension: Lua 5.1 vs 5.4 vs LuaJIT; standalone Luau vs Roblox; browser vs Node vs Bun vs Deno; JavaScript vs TypeScript.
3. Read the relevant `rules/<language>/` pack and specialized skill only when needed. Do not load every language into context. For Lua in a Rojo project, inspect the instance mapping and source before assuming the file is Luau.
4. Use existing libraries, conventions and architecture. Do not change package managers, module systems, language versions or formatting as a side effect of a bug fix.
5. Clarify unavailable platform details instead of inventing APIs. Consult version-matched documentation when necessary.

## Implementation Loop

- Reproduce the failure or state concrete acceptance criteria before editing.
- Write a failing regression test when practical. Cover happy path, boundary values, invalid input, cancellation and resource cleanup as applicable.
- Implement the smallest correct change with explicit public contracts and validation at trust boundaries.
- Prefer the project's existing formatter, linter, type checker and test runner. Inspect package scripts before executing them; project files can contain arbitrary commands.
- Start with targeted tests, then run broader checks. Report the exact commands and results. Never say a test passed if its runtime was unavailable.
- Review the diff for accidental changes, compatibility, concurrency issues and security problems.

## Verification by Ecosystem

| Language | Useful checks (only if configured/installed) |
| --- | --- |
| Lua | Version-matched `luac -p`, Luacheck, StyLua `--check`, Busted |
| Luau | `luau-analyze`, StyLua configured for Luau; Studio/TestEZ for Roblox |
| JavaScript | Existing ESLint and tests; `node --check` for Node-compatible files |
| TypeScript | Project typecheck (often `tsc --noEmit`), existing lint/tests |
| Python | Project pytest/unittest, Ruff, configured mypy/pyright |
| Go | `gofmt`, `go vet ./...`, `go test ./...`, race tests where supported |
| Rust | `cargo fmt --check`, `cargo clippy`, `cargo test` |
| C/C++ | Existing CMake/Make build, CTest, sanitizers on supported targets |
| C# | Existing `dotnet build`, `dotnet test`, analyzers |
| Java/Kotlin | Repository Maven/Gradle wrapper, tests, configured static analysis |
| PHP/Ruby/Swift/Dart | Existing Composer/Bundler/Swift/Flutter tooling and tests |

These are suggestions, not commands to execute blindly. Resolve the repository's actual task names and installed tools first. Compilers and builds may execute project code.

## Failure Modes to Avoid

- Do not insert TypeScript syntax into `.js`, Luau syntax into portable Lua, or Roblox APIs into standalone Luau.
- Do not introduce a dependency just to perform a trivial standard-library operation.
- Do not bypass errors with `any`, `@ts-ignore`, broad exception swallowing or disabled lint rules.
- Keep secrets out of code and logs; treat all client input as untrusted.
- Measure before optimizing; never promise model accuracy or benchmark improvements from instruction packs alone.
