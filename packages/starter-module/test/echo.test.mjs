import assert from 'node:assert/strict';
import { realpathSync } from 'node:fs';
import test from 'node:test';
import { bootstrapRuntimeHost, JsonRpcProtocol } from '@stateflowx/runtime';
import { StarterModule } from '@stateflowx/starter-module';

test('starter.echo returns the original message and request ID', { timeout: 10000 }, async () => {
  for (const name of ['runtime', 'starter-module']) {
    const entry = new URL(import.meta.resolve(`@stateflowx/${name}`));
    const expected = new URL(`../../${name}/dist/index.js`, import.meta.url);
    assert.equal(realpathSync(entry), realpathSync(expected));
  }

  const host = await bootstrapRuntimeHost({
    runtime: { protocol: new JsonRpcProtocol(), store: false },
    apps: [new StarterModule()],
    http: { host: '127.0.0.1', port: 0 },
  });
  try {
    const response = await fetch(`http://127.0.0.1:${host.http.port}/rpc`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0', id: 16, method: 'starter.echo',
        params: { message: 'Hello, StateFlowX!' },
      }),
      signal: AbortSignal.timeout(5000),
    });
    assert.ok(response.ok, `HTTP ${response.status}`);
    assert.deepEqual(await response.json(), {
      jsonrpc: '2.0', id: 16, result: { message: 'Hello, StateFlowX!' },
    });
  } finally {
    await host.close();
  }
});
