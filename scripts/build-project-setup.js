#!/usr/bin/env node
'use strict';

// Produce a small, dependency-free npm-compatible archive for GitHub Releases.
// This is independent of the full aip-universal npm publication lifecycle.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const { PROFILES } = require('./lib/project-setup');
const root = path.resolve(__dirname, '..');
const output = path.resolve(process.argv[2] || process.cwd());
const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-project-package-'));
try {
  fs.mkdirSync(output, { recursive: true });
  const files = ['scripts/init.js', 'scripts/lib/project-setup.js', 'LICENSE', 'THIRD_PARTY_NOTICES.md'];
  const skills = new Set(['programming-languages', ...Object.values(PROFILES).flatMap(p => p.skills)]);
  for (const skill of skills) files.push(`skills/${skill}/SKILL.md`);
  const rules = new Set(['common', ...Object.values(PROFILES).map(p => p.rules)]);
  for (const namespace of rules) {
    for (const entry of fs.readdirSync(path.join(root, 'rules', namespace), { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.md')) files.push(`rules/${namespace}/${entry.name}`);
    }
  }
  for (const file of files) {
    fs.mkdirSync(path.dirname(path.join(staging, file)), { recursive: true });
    fs.copyFileSync(path.join(root, file), path.join(staging, file));
  }
  fs.copyFileSync(path.join(root, 'docs/PROJECT-SETUP.md'), path.join(staging, 'README.md'));
  fs.writeFileSync(path.join(staging, 'package.json'), JSON.stringify({
    name: 'aip-project-setup', version: '0.1.0',
    description: 'Dependency-free, language-aware AIP project setup for OpenCode, Codex, Claude and Cursor',
    bin: { 'aip-init': 'scripts/init.js' },
    engines: { node: '>=18' }, license: 'MIT',
    author: { name: 'Idris Vale', email: 'idrisvale.dev@gmail.com' },
    repository: { type: 'git', url: 'https://github.com/idrisvale-dev/AIP.git' },
  }, null, 2) + '\n');
  // No install/prepack hooks or dependencies exist in this staging package.
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const result = execFileSync(npm, ['pack', '--ignore-scripts', '--json', '--pack-destination', output], { cwd: staging, encoding: 'utf8', shell: process.platform === 'win32' });
  process.stdout.write(result);
} finally {
  fs.rmSync(staging, { recursive: true, force: true });
}
