#!/usr/bin/env node
'use strict';
const assert = require('assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { languagesFrom, detectLanguages, mergeBlock, planProject, applyProject, PROFILES } = require('../../scripts/lib/project-setup');
const sourceRoot = path.resolve(__dirname, '../..');
let passed = 0;
let failed = 0;
function test(name, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-project-test-'));
  try { fn(dir); passed++; console.log(`PASS ${name}`); }
  catch (error) { failed++; console.error(`FAIL ${name}: ${error.stack}`); }
  finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
function put(dir, file, text = '') { const f = path.join(dir, file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); }
function install(dir, extra = {}) { const p = planProject({ projectDir: dir, ...extra }); applyProject(p); return p; }
function cli(dir, args) { return spawnSync(process.execPath, [path.join(sourceRoot, 'scripts/init.js'), '--dir', dir, ...args], { encoding: 'utf8' }); }

test('aliases, deduplication and invalid languages', () => {
  assert.deepEqual(languagesFrom('Lua,roblox,js,js,ts,golang,c++'), ['cpp','go','javascript','lua','luau','typescript']);
  assert.throws(() => languagesFrom('../../oops'));
  assert.throws(() => languagesFrom(''));
  assert.throws(() => languagesFrom('toString'));
});
test('polyglot detection skips dependencies and symlinks', dir => {
  for (const file of ['src/a.lua','src/b.luau','src/c.js','src/d.ts','src/e.py','src/f.rs','src/g.go','src/h.cpp']) put(dir, file);
  put(dir, 'node_modules/hidden/test.php');
  fs.symlinkSync(path.join(dir, 'node_modules'), path.join(dir, 'linked'));
  assert.deepEqual(detectLanguages(dir).languages, ['cpp','go','javascript','lua','luau','python','rust','typescript']);
});
test('Rojo evidence retains Lua ambiguity', dir => {
  put(dir, 'default.project.json', '{}'); put(dir, 'main.lua');
  const detection = detectLanguages(dir);
  assert.equal(detection.rojo, true);
  assert.deepEqual(detection.languages, ['lua', 'luau']);
});
test('bounded scans report truncation', dir => {
  for (let i = 0; i < 10; i++) put(dir, `${i}.js`);
  assert.equal(detectLanguages(dir, 3).truncated, true);
});
test('dry plan has no filesystem side effects', dir => {
  const p = planProject({ projectDir: dir, languages: 'lua,luau,javascript' });
  assert(p.writes.length > 3);
  assert.deepEqual(fs.readdirSync(dir), []);
  assert(!p.writes.some(x => x.file.includes('python')));
});
test('all language packs exist and install', dir => {
  install(dir, { languages: Object.keys(PROFILES).join(',') });
  assert(fs.existsSync(path.join(dir, '.aip/PROGRAMMING.md')));
});
test('existing instructions preserved and re-run is idempotent', dir => {
  put(dir, 'AGENTS.md', '# My instructions\nKeep this text.\n');
  install(dir, { languages: 'lua' });
  const first = fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8');
  install(dir, { languages: 'lua' });
  assert.equal(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), first);
  assert(first.startsWith('# My instructions\nKeep this text.\n'));
});
test('explicit languages replace only managed obsolete files', dir => {
  install(dir, { languages: 'lua' });
  put(dir, '.aip/custom.md', 'Mine');
  install(dir, { languages: 'javascript' });
  assert(!fs.existsSync(path.join(dir, '.aip/skills/lua-patterns/SKILL.md')));
  assert.equal(fs.readFileSync(path.join(dir, '.aip/custom.md'), 'utf8'), 'Mine');
});
test('locally edited managed files block updates and uninstall', dir => {
  install(dir, { languages: 'lua' }); put(dir, '.aip/rules/lua/coding-style.md', 'custom');
  assert.throws(() => planProject({ projectDir: dir, languages: 'javascript' }), /Locally edited/);
  assert.throws(() => planProject({ projectDir: dir, uninstall: true }), /Locally edited/);
  assert(!fs.existsSync(path.join(dir, '.aip/rules/javascript/coding-style.md')));
});
test('unmanaged file conflicts abort before writes', dir => {
  put(dir, '.aip/PROGRAMMING.md', 'my guide');
  assert.throws(() => install(dir, { languages: 'lua' }), /unmanaged/);
  assert(!fs.existsSync(path.join(dir, 'AGENTS.md')));
});
test('symlinked managed directories and instructions are rejected', dir => {
  put(dir, 'outside/keep', 'safe'); fs.symlinkSync(path.join(dir, 'outside'), path.join(dir, '.aip'));
  assert.throws(() => planProject({ projectDir: dir }), /symlink/);
  fs.unlinkSync(path.join(dir, '.aip'));
  fs.symlinkSync(path.join(dir, 'outside/keep'), path.join(dir, 'AGENTS.md'));
  assert.throws(() => planProject({ projectDir: dir }), /symlink/);
  assert.equal(fs.readFileSync(path.join(dir, 'outside/keep'), 'utf8'), 'safe');
});
test('tampered state cannot escape project', dir => {
  put(dir, '.aip/project-state.json', JSON.stringify({ version: 1, target: 'opencode', hashes: { '.aip/../../outside': 'x' } }));
  assert.throws(() => planProject({ projectDir: dir }), /Unsafe/);
});
test('malformed instruction markers abort', () => {
  assert.throws(() => mergeBlock('<!-- AIP:BEGIN language-guidance -->', 'block'), /Malformed/);
  assert.throws(() => mergeBlock('<!-- AIP:END language-guidance --><!-- AIP:BEGIN language-guidance -->', 'block'), /Malformed/);
});
test('uninstall retains user instructions and unmanaged files', dir => {
  put(dir, 'AGENTS.md', '# Mine\n'); install(dir, { languages: 'lua' });
  put(dir, '.aip/notes.txt', 'keep');
  install(dir, { uninstall: true });
  assert.equal(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8').trim(), '# Mine');
  assert.equal(fs.readFileSync(path.join(dir, '.aip/notes.txt'), 'utf8'), 'keep');
  assert(!fs.existsSync(path.join(dir, '.aip/project-state.json')));
});
test('new instruction file removed on uninstall', dir => {
  install(dir, { languages: 'lua' }); install(dir, { uninstall: true });
  assert(!fs.existsSync(path.join(dir, 'AGENTS.md')));
});
test('all four target entrypoints work without changing runtime config', dir => {
  for (const target of ['claude', 'cursor', 'opencode', 'codex']) {
    const project = path.join(dir, target); fs.mkdirSync(project);
    put(project, 'opencode.json', '{"model":"keep-me"}\n');
    install(project, { target, languages: 'luau' });
    assert.equal(fs.readFileSync(path.join(project, 'opencode.json'), 'utf8'), '{"model":"keep-me"}\n');
    if (target === 'cursor') {
      const text = fs.readFileSync(path.join(project, '.cursor/rules/aip-languages.mdc'), 'utf8');
      assert(text.includes('alwaysApply: true'));
      install(project, { target, languages: 'luau' });
      assert.equal(fs.readFileSync(path.join(project, '.cursor/rules/aip-languages.mdc'), 'utf8'), text);
    }
    install(project, { target, uninstall: true });
  }
});
test('target switching requires explicit uninstall', dir => {
  install(dir, { languages: 'lua' });
  assert.throws(() => planProject({ projectDir: dir, target: 'claude' }), /uninstall/);
});
test('CLI preview, JSON, report and errors', dir => {
  put(dir, 'main.lua');
  let result = cli(dir, ['--dry-run', '--json']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).languages, ['lua']);
  assert(!fs.existsSync(path.join(dir, '.aip')));
  result = cli(dir, ['--report']);
  assert.equal(result.status, 0, result.stderr);
  assert(JSON.parse(result.stdout).checks.lua);
  assert.equal(cli(dir, ['--languages']).status, 1);
  assert.equal(cli(dir, ['--target', 'invalid']).status, 1);
  assert.equal(cli(dir, ['--unknown']).status, 1);
});
test('generic setup works for empty project', dir => {
  const p = install(dir);
  assert.deepEqual(p.languages, []);
  assert(fs.readFileSync(path.join(dir, '.aip/PROGRAMMING.md'), 'utf8').includes('No language detected'));
});
console.log(`\nPassed: ${passed}\nFailed: ${failed}`);
process.exitCode = failed ? 1 : 0;
