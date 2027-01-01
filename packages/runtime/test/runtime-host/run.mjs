import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

function run(...args) {
  const child = spawnSync(process.execPath, args, {
    timeout: 15000,
    stdio: 'inherit',
    env: { PATH: process.env.PATH },
  });
  if (child.error) throw child.error;
  assert.equal(child.status, 0);
}
const digest = () =>
  createHash('sha256').update(readFileSync('main.mjs')).digest('hex');
const original = digest();
console.log('Launcher SHA-256', original);
for (const mode of ['embedded', 'http', 'websocket', 'both']) {
  writeFileSync(
    'settings.config.json',
    JSON.stringify({ config: `${mode}.mjs` })
  );
  run('observe.mjs');
  assert.equal(digest(), original);
}
run('--test', 'lifecycle.test.mjs');
run('--test', 'providers.test.mjs');
