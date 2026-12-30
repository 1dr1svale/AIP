---
paths:
  - "**/*.js"
  - "**/*.jsx"
  - "**/*.mjs"
  - "**/*.cjs"
---
# JavaScript Coding and Verification

- Detect Node/browser/Bun/Deno, supported versions and ESM/CommonJS before selecting APIs.
- Keep JavaScript as JavaScript; use JSDoc where useful, not TypeScript syntax or an unsolicited migration.
- Preserve valid falsy values with explicit checks/`??`; validate all external input at runtime.
- Await or supervise promises; avoid async `forEach`, unbounded concurrency and swallowed errors.
- Bound retries/timeouts, honor cancellation and clean listeners, timers, streams and sockets.
- Avoid eval, shell interpolation, unsafe HTML, prototype pollution and credential logging.
- Use the existing package manager, lockfile, linter and tests. Report exactly what ran and what could not run.
- Read `skills/javascript-patterns/SKILL.md` when available.
