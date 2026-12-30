---
paths:
  - "**/*.lua"
---
# Lua Coding and Verification

- Identify Lua 5.1/5.4/LuaJIT and host APIs before changing code; do not use Luau syntax in portable Lua.
- Use local variables, explicit module returns and minimal metatable magic. Do not leak globals.
- Distinguish sequences from sparse maps: `#` and `ipairs` are not generic table counts/iteration.
- Only `nil` and `false` are falsy; preserve legitimate `false` values and multiple returns.
- Check errors and close resources; never execute untrusted code with `load`/`dofile` or shell interpolation.
- Run configured, version-matched syntax/lint/tests; report unavailable tools honestly.
- For implementation details read `skills/lua-patterns/SKILL.md` when available.
