---
name: javascript-patterns
description: Implement and debug JavaScript for Node, browsers, Bun or Deno with correct module boundaries, async cancellation, runtime validation, resource cleanup and focused tests without requiring a TypeScript migration.
metadata:
  origin: AIP
---

# JavaScript Engineering

## When to Activate

Use for `.js`, `.jsx`, `.mjs` and `.cjs`. Read `package.json`, `engines`, `type`, lockfiles, browser targets and existing scripts before choosing APIs.

## Runtime and Modules

- Respect ESM vs CommonJS, package exports and extension rules. Do not mix `require` and `import` casually or change `type` globally to fix one file.
- Keep Node-specific modules out of browser bundles. Node, Bun and Deno compatibility is not guaranteed merely because all execute JavaScript.
- Reuse the existing package manager and test runner. Do not rewrite a lockfile or add a framework during an unrelated change.
- Use JSDoc for useful public contracts; do not insert TypeScript annotations into JavaScript source.

## Correctness

- Distinguish `null`, `undefined`, `0`, `false` and empty strings. Prefer `??` over `||` when falsy values are legitimate.
- Avoid `async` callbacks in `forEach`. Use `for...of` for serial work and bounded concurrency for independent work; `Promise.all` does not cancel sibling work on failure.
- Await or explicitly supervise every promise. Preserve error causes; never swallow exceptions or return fake success.
- Use timeouts and `AbortSignal` for cancellable I/O when supported; clean up listeners, timers, streams and sockets in `finally`/teardown.
- Handle partial failure, retry bounds, idempotency and backpressure. Do not retry non-idempotent operations blindly.
- Floating-point numbers are not exact money; large integers may exceed the safe range. Use appropriate units/types and serialization at boundaries.

## Trust Boundaries

- Parse and validate network, environment and storage input. Static annotations do not validate runtime data.
- Avoid `eval`, `new Function`, untrusted dynamic imports, shell interpolation, unsafe HTML and prototype-polluting object merges.
- Use parameterized database queries and safe DOM APIs. Check authorization server-side even if the UI hides an action.
- Do not log credentials, tokens or full sensitive payloads.

## Verification

Use configured lint/tests and runtime-matched syntax checks. Test async rejection, timeout, cancellation, empty input, falsy values, cleanup and invalid external data. Fake timers must not hide unresolved async work; close resources after tests. Do not assume `npm test`, Vitest or Jest exists: inspect scripts first.
