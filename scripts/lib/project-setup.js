'use strict';

// Lightweight project setup deliberately uses only Node built-ins. It neither
// executes project scripts nor installs compilers, plugins, hooks or dependencies.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '../..');
const START = '<!-- AIP:BEGIN language-guidance -->';
const END = '<!-- AIP:END language-guidance -->';
const TARGETS = { opencode: 'AGENTS.md', codex: 'AGENTS.md', claude: 'CLAUDE.md', cursor: '.cursor/rules/aip-languages.mdc' };
const SKIP = new Set(['.git', '.aip', '.cursor', 'node_modules', 'vendor', 'dist', 'build', 'coverage', '.venv', 'venv', '.next', '.cache', 'opencode']);
const PROFILES = {
  lua: { extensions: ['.lua'], rules: 'lua', skills: ['lua-patterns'], checks: ['Version-matched luac -p, Luacheck, StyLua --check, Busted or host tests'] },
  luau: { extensions: ['.luau'], rules: 'luau', skills: ['luau-patterns'], checks: ['luau-analyze with project definitions; Roblox Studio/TestEZ for engine behavior'] },
  javascript: { extensions: ['.js', '.jsx', '.mjs', '.cjs'], rules: 'javascript', skills: ['javascript-patterns'], checks: ['Existing package lint/test scripts; runtime-compatible syntax checks'] },
  typescript: { extensions: ['.ts', '.tsx', '.mts', '.cts'], rules: 'typescript', skills: ['javascript-patterns'], checks: ['Existing typecheck, lint and test scripts; tsc --noEmit if configured'] },
  python: { extensions: ['.py', '.pyi'], rules: 'python', skills: ['python-patterns', 'python-testing'], checks: ['Configured pytest/unittest, Ruff and mypy/pyright'] },
  go: { extensions: ['.go'], rules: 'golang', skills: ['golang-patterns', 'golang-testing'], checks: ['gofmt, go vet ./..., go test ./...'] },
  rust: { extensions: ['.rs'], rules: 'rust', skills: ['rust-patterns', 'rust-testing'], checks: ['cargo fmt --check, cargo clippy, cargo test'] },
  cpp: { extensions: ['.c', '.h', '.cc', '.cpp', '.hpp', '.cxx'], rules: 'cpp', skills: ['cpp-coding-standards', 'cpp-testing'], checks: ['Existing build and CTest; configured sanitizers; distinguish C from C++'] },
  csharp: { extensions: ['.cs'], rules: 'csharp', skills: ['dotnet-patterns', 'csharp-testing'], checks: ['dotnet build and dotnet test using the project solution'] },
  java: { extensions: ['.java'], rules: 'java', skills: ['java-coding-standards'], checks: ['Existing Maven/Gradle wrapper build and tests'] },
  kotlin: { extensions: ['.kt', '.kts'], rules: 'kotlin', skills: ['kotlin-patterns', 'kotlin-testing'], checks: ['Existing Gradle wrapper and configured Kotlin checks'] },
  php: { extensions: ['.php'], rules: 'php', skills: [], checks: ['Configured Composer scripts, PHPUnit/Pest and static analysis'] },
  ruby: { extensions: ['.rb'], rules: 'ruby', skills: [], checks: ['Configured Bundler/RSpec/Minitest and RuboCop'] },
  swift: { extensions: ['.swift'], rules: 'swift', skills: [], checks: ['Existing Swift/Xcode build and tests'] },
  dart: { extensions: ['.dart'], rules: 'dart', skills: ['dart-flutter-patterns'], checks: ['dart analyze and configured Dart/Flutter tests'] },
};
const ALIASES = { js: 'javascript', ts: 'typescript', golang: 'go', 'c++': 'cpp', c: 'cpp', 'c#': 'csharp', roblox: 'luau' };

function languagesFrom(value) {
  const selected = String(value).split(',').map(x => x.trim().toLowerCase()).filter(Boolean).map(x => Object.hasOwn(ALIASES, x) ? ALIASES[x] : x);
  if (!selected.length) throw new Error('Choose at least one language.');
  for (const item of selected) {
    if (!Object.hasOwn(PROFILES, item)) throw new Error(`Unknown language: ${item}. Available: ${Object.keys(PROFILES).join(', ')}`);
  }
  return [...new Set(selected)].sort();
}

function detectLanguages(projectDir, limit = 20000) {
  const found = new Set();
  let scanned = 0;
  let truncated = false;
  let rojo = false;
  function walk(dir, depth) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (scanned >= limit) { truncated = true; return; }
      scanned += 1;
      if (entry.isSymbolicLink() || SKIP.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (depth < 12) walk(full, depth + 1);
        else truncated = true;
        continue;
      }
      if (!entry.isFile()) continue;
      if (entry.name.endsWith('.project.json')) rojo = true;
      const ext = path.extname(entry.name).toLowerCase();
      for (const [name, profile] of Object.entries(PROFILES)) {
        if (profile.extensions.includes(ext)) found.add(name);
      }
      const manifestLanguages = { 'package.json': 'javascript', 'tsconfig.json': 'typescript', 'pyproject.toml': 'python', 'go.mod': 'go', 'Cargo.toml': 'rust', 'pom.xml': 'java', 'composer.json': 'php', 'Gemfile': 'ruby', 'Package.swift': 'swift', 'pubspec.yaml': 'dart' };
      if (manifestLanguages[entry.name]) found.add(manifestLanguages[entry.name]);
    }
  }
  walk(projectDir, 0);
  // A Rojo marker is evidence of Luau, not proof that all .lua files are Luau.
  if (rojo) found.add('luau');
  return { languages: [...found].sort(), scanned, truncated, rojo };
}

function sha(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function assertSafePath(root, relative) {
  if (!relative || path.isAbsolute(relative) || relative.includes('\\') || relative.split('/').some(x => x === '..' || x === '.' || !x)) {
    throw new Error(`Unsafe project path: ${relative}`);
  }
  let current = root;
  for (const part of relative.split('/')) {
    current = path.join(current, part);
    try {
      if (fs.lstatSync(current).isSymbolicLink()) throw new Error(`Refusing to follow symlink: ${relative}`);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return current;
}

function mergeBlock(existing, block) {
  const start = existing.indexOf(START);
  const end = existing.indexOf(END);
  if (start === -1 && end === -1) return existing + (existing && !existing.endsWith('\n') ? '\n' : '') + (existing ? '\n' : '') + block;
  if (start < 0 || end < start || existing.indexOf(START, start + START.length) !== -1 || existing.indexOf(END, end + END.length) !== -1) {
    throw new Error('Malformed or duplicate AIP instruction markers. Repair them before running init.');
  }
  return existing.slice(0, start) + block.trimEnd() + existing.slice(end + END.length);
}

function planProject({ projectDir, target = 'opencode', languages, sourceRoot = ROOT, uninstall = false }) {
  const root = fs.realpathSync(projectDir);
  if (!Object.hasOwn(TARGETS, target)) throw new Error(`Unknown target: ${target}. Choose ${Object.keys(TARGETS).join(', ')}`);
  const statePath = assertSafePath(root, '.aip/project-state.json');
  const state = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : null;
  if (state && (state.version !== 1 || !state.hashes || !Object.hasOwn(TARGETS, state.target))) throw new Error('Invalid AIP project state.');
  if (state && state.target !== target) throw new Error(`This project was initialized for ${state.target}. Use --target ${state.target} --uninstall before switching.`);
  const instructionPath = TARGETS[target];
  const instructionFile = assertSafePath(root, instructionPath);
  const existing = fs.existsSync(instructionFile) ? fs.readFileSync(instructionFile, 'utf8') : '';
  const writes = new Map();
  const deletes = [];
  const hashes = {};
  const add = (relative, text) => {
    assertSafePath(root, relative);
    writes.set(relative, text);
    hashes[relative] = sha(text);
  };
  const detection = detectLanguages(root);
  const selected = languages ? languagesFrom(languages) : detection.languages;
  if (!uninstall) {
    const namespaces = new Set(['common', ...selected.map(x => PROFILES[x].rules)]);
    for (const namespace of namespaces) {
      const dir = path.join(sourceRoot, 'rules', namespace);
      if (!fs.existsSync(dir)) throw new Error(`Missing packaged rules: ${namespace}`);
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isFile() && entry.name.endsWith('.md')) add(`.aip/rules/${namespace}/${entry.name}`, fs.readFileSync(path.join(dir, entry.name), 'utf8'));
      }
    }
    const skills = new Set(['programming-languages', ...selected.flatMap(x => PROFILES[x].skills)]);
    for (const skill of skills) {
      const file = path.join(sourceRoot, 'skills', skill, 'SKILL.md');
      if (!fs.existsSync(file)) throw new Error(`Missing packaged skill: ${skill}`);
      add(`.aip/skills/${skill}/SKILL.md`, fs.readFileSync(file, 'utf8'));
    }
    const guide = [
      '# AIP project programming guidance', '',
      'Read `.aip/skills/programming-languages/SKILL.md` before implementing changes.',
      'Read `.aip/rules/common/*.md`, then only the rules and skills relevant to the files being changed.',
      'Local project instructions take precedence over generic guidance. Do not execute project scripts without reviewing them.',
      'Common rules may mention optional agents or hooks from the full plugin. Use those only if already installed; otherwise perform the review/test workflow directly and do not invent unavailable tools.',
      'These are instructions, not model weights or installed language servers. Never claim checks ran when tools are unavailable.', '',
      ...selected.flatMap(language => {
        const p = PROFILES[language];
        return [`## ${language}`, `- Rules: \`.aip/rules/${p.rules}/*.md\``, ...p.skills.map(s => `- Skill: \`.aip/skills/${s}/SKILL.md\``), ...p.checks.map(c => `- Suggested verification (inspect configuration first): ${c}`), ''];
      }),
      ...(selected.length ? [] : ['No language detected. Generic programming guidance is installed. Re-run init after adding source files or pass --languages lua,luau,javascript.', '']),
    ].join('\n');
    add('.aip/PROGRAMMING.md', guide);
    let block = `${START}\n## AIP language-aware workflow\n\nBefore coding, read \`.aip/PROGRAMMING.md\` and its relevant language guidance.\nUse project-native tests, type checks and linters; report exact results and missing tools.\n${END}\n`;
    if (target === 'cursor' && !existing) block = '---\ndescription: AIP language-aware programming workflow\nalwaysApply: true\n---\n\n' + block;
    writes.set(instructionPath, mergeBlock(existing, block));
  } else {
    if (!state) throw new Error('No lightweight AIP project installation found.');
    const start = existing.indexOf(START);
    const end = existing.indexOf(END);
    mergeBlock(existing, ''); // Validate marker structure before deleting anything.
    if (start !== -1) {
      const remaining = existing.slice(0, start) + existing.slice(end + END.length).replace(/^\r?\n/, '');
      const cursorHeader = '---\ndescription: AIP language-aware programming workflow\nalwaysApply: true\n---';
      if (!remaining.trim() || (target === 'cursor' && remaining.trim() === cursorHeader)) deletes.push(instructionPath);
      else writes.set(instructionPath, remaining);
    }
  }
  // Preflight all managed paths before applying any change. Locally edited files
  // are never overwritten/deleted, even on re-run or uninstall.
  for (const [relative, hash] of Object.entries(state ? state.hashes : {})) {
    if (!relative.startsWith('.aip/') || relative === '.aip/project-state.json' || typeof hash !== 'string') throw new Error('Invalid managed path in AIP state.');
    const file = assertSafePath(root, relative);
    if (fs.existsSync(file) && sha(fs.readFileSync(file, 'utf8')) !== hash) throw new Error(`Locally edited managed file: ${relative}. Save your edits elsewhere before retrying.`);
    if (!writes.has(relative)) deletes.push(relative);
  }
  for (const [relative, content] of writes) {
    const file = assertSafePath(root, relative);
    if (relative !== instructionPath && fs.existsSync(file) && !(state && Object.hasOwn(state.hashes, relative)) && fs.readFileSync(file, 'utf8') !== content) {
      throw new Error(`Existing unmanaged file would be overwritten: ${relative}`);
    }
  }
  if (uninstall) deletes.push('.aip/project-state.json');
  else writes.set('.aip/project-state.json', JSON.stringify({ version: 1, target, languages: selected, hashes }, null, 2) + '\n');
  return { root, target, languages: selected, detection, writes: [...writes].map(([file, content]) => ({ file, content })), deletes: [...new Set(deletes)], uninstall };
}

function applyProject(plan) {
  // Recheck path safety immediately before each write. Write temporary files in
  // the same directory, then rename; instructions are placed after their guides.
  for (const { file, content } of plan.writes) {
    const destination = assertSafePath(plan.root, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    const temporary = `${destination}.aip-${crypto.randomBytes(8).toString('hex')}.tmp`;
    try {
      fs.writeFileSync(temporary, content, { flag: 'wx' });
      fs.renameSync(temporary, destination);
    } finally {
      if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
    }
  }
  for (const relative of plan.deletes) {
    const file = assertSafePath(plan.root, relative);
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
}

module.exports = { PROFILES, TARGETS, languagesFrom, detectLanguages, mergeBlock, planProject, applyProject };
