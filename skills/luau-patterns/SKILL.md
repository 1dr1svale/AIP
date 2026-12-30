---
name: luau-patterns
description: Build and review typed Luau and Roblox code with strict types, client-server trust boundaries, validated remotes, safe DataStore operations, lifecycle cleanup and platform-aware testing.
metadata:
  origin: AIP
---

# Luau and Roblox Engineering

## When to Activate

Use for `.luau`, `.lua` confirmed as Luau, Rojo projects and Roblox scripts. First distinguish standalone Luau from Roblox: Luau itself does not provide `game`, services or Instances.

## Types and Structure

- Prefer `--!strict` in new modules where the project supports it; do not silence existing diagnostics with `any` or unsafe casts.
- Export reusable types and typed module interfaces. Narrow `unknown` and optional values before use; validate runtime data separately from static types.
- Follow the project's Rojo instance tree. Keep server-only authority and secrets in server-only containers, not replicated modules.
- Cache services with `game:GetService`, follow the project's dependency pattern, and separate pure business logic from Instance/network adapters.
- Use bounded `WaitForChild` when replication timing requires it, and handle a missing result. Avoid unbounded waits that conceal missing assets.

```luau
--!strict
local Inventory = {}
export type Item = { id: string, quantity: number }

function Inventory.total(items: {Item}): number
    local result = 0
    for _, item in items do
        result += item.quantity
    end
    return result
end

return Inventory
```

## Server Authority

For every RemoteEvent/RemoteFunction handler:

1. Treat the engine-provided `player` as the caller. Never trust a client-supplied user identity.
2. Validate argument types, shape, string/table size and numeric bounds; reject NaN and infinities where numbers must be finite.
3. Verify permissions, ownership, distance, current state and cooldown on the server.
4. Rate-limit per player and operation, bound expensive work, and clear per-player state on departure.
5. Compute prices, rewards, damage and inventory mutations on the server. Never accept a client-supplied result as authority.

Do not expose generic arbitrary Instance mutation, command execution or server-module dispatch over a remote. Avoid synchronous client calls that can stall a server path.

## Persistence and Lifecycle

- Wrap DataStore calls in protected calls, respect budgets, and retry transient failures with bounded backoff. Do not silently replace failed reads with data that will overwrite existing progress.
- Prefer `UpdateAsync` for conflict-aware updates. Its callback must not yield and may run repeatedly; keep it deterministic and side-effect-free.
- Document session ownership/concurrency and idempotency for purchases/rewards. `UpdateAsync` alone does not solve every session-locking problem.
- Disconnect `RBXScriptConnection`s, cancel owned tasks and destroy owned Instances on teardown. Prefer events to busy loops.
- Clean up player-keyed tables on `PlayerRemoving`; use bounded shutdown save handling rather than promising guaranteed persistence.

## Verification

Run configured `luau-analyze` and a Luau-aware formatter for pure Luau. Roblox engine globals and types need the project's definitions/tooling, and gameplay/replication tests need Studio or its configured runner (for example TestEZ). Do not claim standalone CLI tests prove Roblox replication correctness. Test malformed remotes, unauthorized actions, replay/rate limits, data conflicts and cleanup.
