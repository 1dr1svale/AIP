'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');

const SERVER = path.join(__dirname, '..', '..', 'scripts', 'aip-mcp.mjs');

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  PASS ${name}`);
    passed += 1;
  } catch (error) {
    console.log(`  FAIL ${name}`);
    console.log(`    ${error.stack || error.message}`);
    failed += 1;
  }
}

function createFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-mcp-'));
  fs.mkdirSync(path.join(root, 'skills', 'verification-loop'), { recursive: true });
  fs.mkdirSync(path.join(root, 'agents'), { recursive: true });
  fs.mkdirSync(path.join(root, 'rules', 'common'), { recursive: true });
  fs.mkdirSync(path.join(root, 'commands'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'skills', 'verification-loop', 'SKILL.md'),
    '---\nname: verification-loop\ndescription: Verify changes with tests.\n---\n# Verification Loop\nRun tests before finishing.\n'
  );
  fs.writeFileSync(path.join(root, 'agents', 'code-reviewer.md'), '# Code Reviewer\nReview changes securely.\n');
  fs.writeFileSync(path.join(root, 'rules', 'common', 'security.md'), '# Security\nNever expose credentials.\n');
  fs.writeFileSync(path.join(root, 'commands', 'plan.md'), '# Plan\nCreate a clear implementation plan.\n');
  return root;
}

async function main() {
  console.log('\n=== Testing AIP local MCP server ===\n');

  await test('catalogs skills, agents, rules, and commands from bounded directories', async () => {
    const { buildAipCatalog } = await import(pathToFileURL(SERVER).href);
    const root = createFixture();
    try {
      const catalog = buildAipCatalog(root);
      assert.deepStrictEqual(
        catalog.map(item => `${item.category}:${item.id}`).sort(),
        ['agents:code-reviewer', 'commands:plan', 'rules:common/security.md', 'skills:verification-loop']
      );
      assert.strictEqual(
        catalog.find(item => item.id === 'verification-loop').description,
        'Verify changes with tests.'
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  await test('searches by query and category with bounded result counts', async () => {
    const { buildAipCatalog, searchAipCatalog } = await import(pathToFileURL(SERVER).href);
    const root = createFixture();
    try {
      const catalog = buildAipCatalog(root);
      const results = searchAipCatalog(catalog, {
        query: 'verify tests',
        category: 'skills',
        limit: 1,
      });
      assert.strictEqual(results.length, 1);
      assert.strictEqual(results[0].id, 'verification-loop');
      assert.strictEqual(searchAipCatalog(catalog, { query: 'xyzmissing', limit: 4 }).length, 0);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  await test('reads allowlisted AIP asset files and blocks path traversal', async () => {
    const { readAipAsset } = await import(pathToFileURL(SERVER).href);
    const root = createFixture();
    try {
      const skill = readAipAsset('skills', 'verification-loop', { root });
      assert.ok(skill.content.includes('Run tests before finishing.'));
      assert.throws(() => readAipAsset('skills', '../package', { root }), /Invalid AIP asset identifier/);
      assert.throws(() => readAipAsset('rules', '../package.json', { root }), /Invalid AIP asset identifier/);
      assert.throws(() => readAipAsset('agents', 'missing-agent', { root }), /not found/);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  await test('starts as stdio MCP and exposes only read-only search and read tools', async () => {
    const child = spawn(process.execPath, [SERVER], {
      cwd: path.dirname(SERVER),
      env: { ...process.env, AIP_MCP_ROOT: path.join(__dirname, '..', '..') },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const pending = new Map();
    let nextId = 1;
    let buffer = '';
    let stderr = '';
    child.stdout.on('data', chunk => {
      buffer += chunk.toString('utf8');
      let newline = buffer.indexOf('\n');
      while (newline >= 0) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        if (line.trim()) {
          const message = JSON.parse(line);
          const waiter = pending.get(message.id);
          if (waiter) {
            pending.delete(message.id);
            clearTimeout(waiter.timeout);
            message.error ? waiter.reject(new Error(message.error.message)) : waiter.resolve(message.result);
          }
        }
        newline = buffer.indexOf('\n');
      }
    });
    child.stderr.on('data', chunk => { stderr += chunk.toString('utf8'); });

    function send(message) { child.stdin.write(`${JSON.stringify(message)}\n`); }
    function request(method, params = {}) {
      const id = nextId++;
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`Timed out waiting for ${method}. ${stderr}`));
        }, 8000);
        pending.set(id, { resolve, reject, timeout });
        send({ jsonrpc: '2.0', id, method, params });
      });
    }

    try {
      const initialized = await request('initialize', {
        protocolVersion: '2025-11-25',
        capabilities: {},
        clientInfo: { name: 'aip-mcp-test', version: '1.0.0' },
      });
      assert.strictEqual(initialized.serverInfo.name, 'aip-local');
      send({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} });
      const listed = await request('tools/list');
      assert.deepStrictEqual(listed.tools.map(tool => tool.name).sort(), ['aip_read', 'aip_search']);
      const searched = await request('tools/call', {
        name: 'aip_search',
        arguments: { query: 'verification loop', category: 'skills', limit: 3 },
      });
      assert.ok(searched.content[0].text.includes('verification-loop'));
      const read = await request('tools/call', {
        name: 'aip_read',
        arguments: { category: 'skills', id: 'verification-loop' },
      });
      assert.ok(read.content[0].text.includes('When to Use'));
    } finally {
      child.stdin.end();
      await new Promise(resolve => {
        if (child.exitCode !== null) return resolve();
        const timeout = setTimeout(() => { child.kill(); resolve(); }, 3000);
        child.once('exit', () => { clearTimeout(timeout); resolve(); });
      });
    }
  });

  console.log(`\nResults: Passed: ${passed}, Failed: ${failed}`);
  if (failed > 0) process.exit(1);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
