---
paths:
  - "**/*.luau"
  - "**/*.lua"
---
# Luau and Roblox Coding and Security

- Use this pack only for confirmed Luau/Roblox projects; a `.lua` extension alone is insufficient.
- Prefer strict types in new modules, typed exports and runtime validation rather than `any` or unchecked casts.
- Distinguish standalone Luau from Roblox engine APIs. Respect Rojo mappings and server/client module boundaries.
- Server-validate every remote: identity, types, finite bounds, permissions, ownership, state and rate limits.
- Keep rewards, purchases, damage and authoritative state on the server. No generic remote code execution.
- Handle DataStore failures and budgets; `UpdateAsync` callbacks must not yield or cause external side effects.
- Disconnect events, cancel owned tasks and clean player state. Avoid busy loops and unbounded waits.
- Use configured Luau analysis and Studio/TestEZ integration tests; do not claim a CLI check validates replication.
- Read `skills/luau-patterns/SKILL.md` when available.
