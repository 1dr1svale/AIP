# Project Setup Preview Validation

Date: 2026-10-19. Platform: Linux. Baseline: `6eef2519514f23dcf66286d359c5bde8b0cf6956`.

## New initializer

- `node tests/scripts/project-setup.test.js`: 19 passed, 0 failed on Node 20.
- The same 19 tests pass on Node 18.
- Tests cover all 15 language profiles, OpenCode/Codex/Claude/Cursor instruction layouts, bounded detection, aliases, Rojo ambiguity, idempotent re-runs, preserved user instructions, ownership/conflict checks, symlink rejection, malformed markers, path traversal rejection, uninstall and CLI errors.
- The exact standalone archive was installed through `npm exec --package=<archive> -- aip-init`, re-run, then uninstalled in a temporary project. User instructions survived and the Lua/Luau/JavaScript guides were selected correctly.
- The standalone archive contains 98 files, is 129,761 bytes compressed and has no npm dependencies or install scripts. It excludes the vendored OpenCode runtime and full hook/plugin runtime.
- SHA-256 of `aip-project-setup-0.1.0.tgz`: `5a1ddf594c3399bfbdab16858e5d61ee4c1f0ffb785bd155d17c55748b1f91ff`.

## Existing paths and packaging

- Install-manifest tests: 41 passed, 0 failed.
- Installer apply tests: 40 passed, 0 failed; legacy JavaScript-to-TypeScript alias behavior was preserved.
- Install-plan tests: 11 passed, 0 failed.
- README clarity tests: 12 passed, 0 failed.
- Configure/install documentation tests: 18 passed, 0 failed.
- npm publish-surface tests: 2 passed, 0 failed; new skills, initializer and documentation are included.
- OpenCode plugin TypeScript build, changed-code ESLint, new-guide Markdown lint, catalog, command registry, manifest/rule/skill validators, Unicode safety and whitespace checks passed.

## Full repository suite is not green

| Checkout | Passed | Failed | Total reported checks |
| --- | ---: | ---: | ---: |
| Unmodified baseline | 3,929 | 86 | 4,015 |
| Upgraded source | 3,948 | 86 | 4,034 |

Both were run with `npm test` under the same Node/Linux environment. The final failing-suite set matches the unmodified baseline; there are no additional failing suites. The 19 additional checks are the initializer tests.

Existing failures include missing workflow/legacy-document fixtures, contradictory plugin-identifier assertions, and existing Claude/Codex setup/provenance checks. They are not represented as passing or fixed by this preview. The standalone initializer does not use the legacy plugin setup implementation.

## Not validated

Native Windows/macOS execution, live Roblox Studio/replication/DataStore behavior and model coding-accuracy benchmarks were not run. The changes add instructions and setup tooling, not new model weights or a measured programming-accuracy gain. This is a separate project-setup preview, not a new publication of `aip-universal` to npm and not a replacement full-plugin release.
