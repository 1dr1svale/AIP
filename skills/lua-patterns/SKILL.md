---
name: lua-patterns
description: Write, debug and review portable Lua, LuaJIT and embedded Lua with version-aware modules, tables, metatables, error handling and tests. Not a substitute for Luau or Roblox guidance.
metadata:
  origin: AIP
---

# Lua Engineering

## When to Activate

Use for `.lua` modules, LuaJIT, embedded scripting, Neovim or game-server Lua. Determine the host API and exact runtime first.

## Runtime Compatibility

- Lua 5.1/LuaJIT and Lua 5.4 are not interchangeable. Check `_VERSION`, runtime configuration and CI; do not execute unknown files just to detect a version.
- `table.unpack` vs `unpack`, integer/bit operations, `_ENV`, `goto`, `utf8` and to-be-closed variables vary by runtime. Use only features the supported runtime provides.
- Framework APIs (Neovim, LÖVE, OpenResty, FiveM) are host-specific. Do not assume one from a `.lua` extension.
- Lua strings are byte sequences. Use an appropriate UTF-8 library when requirements concern characters rather than bytes.

## Modules and Data

Use local variables and explicit module returns. Keep imports near the top; avoid mutating globals, `package.path` or `package.loaded` without a documented host requirement.

```lua
local M = {}

function M.clamp(value, minimum, maximum)
  assert(type(value) == "number", "value must be a number")
  assert(minimum <= maximum, "invalid bounds")
  return math.max(minimum, math.min(maximum, value))
end

return M
```

- Only `false` and `nil` are falsy. `0` and `""` are truthy. Use explicit `nil` checks when `false` is a valid value.
- Treat sequences and dictionaries separately. `#t` is not a reliable count for sparse tables; `ipairs` stops at the first missing index; `pairs` ordering is unspecified.
- Do not delete arbitrary entries while relying on iteration order. Do not share mutable default tables across instances.
- Preserve multiple return values, including trailing `nil`, when wrapping functions. Use version-compatible packing with an explicit count when needed.
- Use metatables sparingly; document `__index`, `__newindex`, equality and ownership instead of hiding control flow.

## Errors, Resources and Security

- Distinguish expected failures (`nil, err`) from programmer errors. Check `io.open` and host API failures; close resources on every path.
- Use `pcall`/`xpcall` at intentional boundaries and propagate useful context. A protected call is not permission to ignore an error.
- Never `load`, `loadstring`, `dofile` or shell-execute untrusted input. A restricted environment alone is not a complete sandbox.
- Avoid interpolating input into shell commands or database queries. Verify host-provided escaping/parameter APIs.
- Coroutine errors and yields need explicit ownership and lifecycle handling; coroutines are not automatically OS-thread parallelism.

## Verification

Use the configured Lua version for syntax checks, Luacheck for accidental globals, StyLua for formatting and Busted or the host's test runner. Test `nil`, `false`, empty and sparse tables, multiple returns, host failures and module state isolation. A Lua syntax check does not validate Luau or host behavior.
