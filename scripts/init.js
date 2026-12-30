#!/usr/bin/env node
'use strict';
const path = require('path');
const { PROFILES, TARGETS, detectLanguages, planProject, applyProject } = require('./lib/project-setup');

function main(argv = process.argv.slice(2)) {
  const options = { projectDir: process.cwd(), target: 'opencode' };
  let dryRun = process.env.AIP_DRY_RUN === '1';
  let json = false;
  let list = false;
  let report = false;
  const flags = { '--dir': 'projectDir', '--target': 'target', '--languages': 'languages' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      console.log(`AIP lightweight project setup (Node.js 18+, no dependencies)\n\nUsage: aip init [options]\n       aip-init [options]\n\nRun inside your project. Defaults to OpenCode; Codex also reads AGENTS.md.\n\n  --target <name>       ${Object.keys(TARGETS).join('|')}\n  --languages <list>    Comma-separated languages; default: auto-detect\n  --dir <path>          Project directory (default: current directory)\n  --dry-run            Preview without writing files\n  --report             Detect languages and show suggested checks only\n  --list               List available languages\n  --uninstall          Remove lightweight managed files and instruction block\n  --json               Machine-readable output\n\nNo model, harness, compiler, hooks or dependencies are installed.\nFull plugin setup remains available separately: aip setup\n`);
      return;
    }
    if (Object.hasOwn(flags, arg)) {
      if (!argv[i + 1] || argv[i + 1].startsWith('--')) throw new Error(`Missing value for ${arg}`);
      options[flags[arg]] = argv[++i];
    } else if (arg === '--dry-run') dryRun = true;
    else if (arg === '--json') json = true;
    else if (arg === '--list') list = true;
    else if (arg === '--report') report = true;
    else if (arg === '--uninstall') options.uninstall = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (list) {
    console.log(json ? JSON.stringify(PROFILES, null, 2) : Object.keys(PROFILES).join('\n'));
    return;
  }
  options.projectDir = path.resolve(options.projectDir);
  if (report) {
    const detection = detectLanguages(options.projectDir);
    console.log(JSON.stringify({ ...detection, checks: Object.fromEntries(detection.languages.map(x => [x, PROFILES[x].checks])), note: 'Suggestions only. No project commands were executed or tools installed.' }, null, 2));
    return;
  }
  const plan = planProject(options);
  if (!dryRun) applyProject(plan);
  const result = { target: plan.target, languages: plan.languages, dryRun, uninstall: !!options.uninstall, written: plan.writes.map(x => x.file), removed: plan.deletes, scanTruncated: plan.detection.truncated };
  if (json) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`AIP ${dryRun ? 'preview' : options.uninstall ? 'removed' : 'ready'} for ${plan.target}.`);
    console.log(`Languages: ${plan.languages.join(', ') || 'generic (none detected)'}`);
    console.log(`${result.written.length} files ${dryRun ? 'would be written' : 'written'}; ${result.removed.length} ${dryRun ? 'would be removed' : 'removed'}.`);
    if (plan.detection.truncated) console.log('Scan limit reached. Use --languages for an explicit stack.');
    if (!options.uninstall) console.log('Open your existing coding agent in this project. Guidance: .aip/PROGRAMMING.md\nNo model, compiler, plugin hooks or dependencies were installed.');
  }
}

if (require.main === module) {
  try { main(); } catch (error) { console.error(`AIP init: ${error.message}`); process.exitCode = 1; }
}
module.exports = { main };
