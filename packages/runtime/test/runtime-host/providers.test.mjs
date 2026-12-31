import assert from 'node:assert/strict';
import { createRequire, registerHooks } from 'node:module';
import { Server } from 'node:net';
import test from 'node:test';

const sdks = ['openai', '@google/generative-ai', '@google/adk'];
const attempts = [];
const blocked = new Error('Unexpected SDK resolution');
registerHooks({
  resolve(name, context, next) {
    if (sdks.some(sdk => name === sdk || name.startsWith(`${sdk}/`))) {
      attempts.push(name);
      throw blocked;
    }
    return next(name, context);
  },
});
for (const sdk of sdks) {
  await assert.rejects(import(`${sdk}/probe`), error => error === blocked);
  assert.throws(() => createRequire(import.meta.url)(sdk), error => error === blocked);
  assert.deepEqual(attempts.splice(0), [`${sdk}/probe`, sdk]);
}
const {
  bootstrapRuntimeHost, JsonRpcProtocol, RuntimeInitializeApp, StoreFactory,
  OpenAIProvider, GeminiProvider, MockProvider, GoogleAdkProvider,
} = await import('@stateflowx/runtime');
const builtins = new Map([
  ['openai', OpenAIProvider], ['gemini', GeminiProvider],
  ['mock', MockProvider], ['google-adk', GoogleAdkProvider],
]);
const entries = [...builtins.keys()].map(provider => ({
  name: provider === 'mock' ? 'local' : provider, provider,
}));
const expected = 'Mock response for prompt: "offline"';

async function start(context, options) {
  const host = await bootstrapRuntimeHost(options);
  context.after(() => host.close());
  return host.runtime.providers;
}

test('a literal executes through the registered alias', async context => {
  const manager = await start(context, { runtime: {
    protocol: new JsonRpcProtocol(), providers: [{ name: 'local', provider: 'mock' }],
  } });
  assert.equal(await manager.execute('local', { prompt: 'offline' }), expected);
});

test('frozen input constructs each entry independently on each host', async context => {
  const providers = Object.freeze([...entries, { name: 'other', provider: 'mock' }].map(Object.freeze));
  const options = Object.freeze({ runtime: Object.freeze({ protocol: new JsonRpcProtocol(), providers }) });
  const instances = new Set();
  for (let index = 0; index < 2; index++) {
    const manager = await start(context, options);
    for (const { name, provider } of providers) {
      const instance = manager.get(name).provider;
      assert.equal(instance.constructor, builtins.get(provider));
      assert.ok(!instances.has(instance));
      instances.add(instance);
    }
  }
});

test('mixed aliases route explicitly without resolving SDKs', async context => {
  const calls = [];
  const custom = {
    async precheck() { calls.push('custom precheck'); },
    async execute() { calls.push('custom execute'); return 'custom'; },
  };
  const protocol = new JsonRpcProtocol();
  const manager = await start(context, {
    runtime: { protocol, providers: [{ name: 'external', provider: custom }, ...entries] },
    apps: [new RuntimeInitializeApp()],
  });
  assert.equal(manager.get('external').provider, custom);
  const local = manager.get('local').provider;
  const precheck = context.mock.method(local, 'precheck');
  const execute = context.mock.method(local, 'execute');
  const config = {
    providers: [{ type: 'local', name: 'local', priority: 1 }, { name: 'external', priority: 0 }],
    flows: [{ name: 'echo', route: 'check.echo', actions: [
      { id: 'echo', type: 'provider', provider: 'local', prompt: 'offline', output: true },
    ] }],
  };
  for (const [id, method, params, result] of [
    [1, 'runtime.precheck', config, { success: true }],
    [2, 'runtime.initialize', config, { success: true }],
    [3, 'check.echo', {}, expected],
  ]) {
    const reply = await protocol.receive({ jsonrpc: '2.0', id, method, params });
    assert.deepEqual(reply, { jsonrpc: '2.0', id, result });
  }
  assert.equal(precheck.mock.callCount(), 1);
  assert.equal(execute.mock.callCount(), 1);
  assert.equal(manager.get('local').priority, 1);
  assert.deepEqual(calls, []);
  assert.deepEqual(attempts, []);
});

test('duplicates, order, priority, retry and fallback match instances', async context => {
  for (const provider of [new MockProvider(), 'mock']) {
    const calls = [];
    const primary = { async execute() { calls.push('primary'); throw new Error('offline'); } };
    const manager = await start(context, { runtime: {
      protocol: new JsonRpcProtocol(), providers: [
        { name: 'local', provider: primary },
        { name: 'first', provider: primary, priority: 1 },
        { name: 'local', provider, priority: 2 },
      ],
    } });
    const local = manager.get('local').provider;
    const execute = local.execute.bind(local);
    context.mock.method(local, 'execute', request => { calls.push('local'); return execute(request); });
    const request = { prompt: 'offline' };
    assert.equal(await manager.execute(undefined, request), expected);
    assert.deepEqual(calls, ['local']);
    manager.setPriority('first', 1);
    manager.setPriority('local', 2);
    manager.get('first').retry.delay = 0;
    assert.equal(await manager.execute(undefined, request), expected);
    assert.deepEqual(calls, ['local', 'primary', 'primary', 'primary', 'local']);
  }
});

test('invalid strings reject before store or listener allocation', async context => {
  const factory = context.mock.method(StoreFactory, 'create');
  const listen = context.mock.method(Server.prototype, 'listen');
  for (const provider of ['', 'private-sentinel', 'Mock', ' mock ']) {
    await assert.rejects(start(context, {
      runtime: {
        protocol: new JsonRpcProtocol(), store: { type: 'memory' },
        providers: [{ name: 'ok', provider: 'mock' }, { name: 'bad', provider }],
      },
      http: { port: 0 }, websocket: { port: 0 },
    }), { name: 'TypeError', message: 'Invalid runtime.providers[1].provider' });
    assert.equal(factory.mock.callCount(), 0);
    assert.equal(listen.mock.callCount(), 0);
  }
});

test('omitted and empty lists support provider-free requests', async context => {
  for (const settings of [{}, { providers: [] }]) {
    const protocol = new JsonRpcProtocol();
    await start(context, { runtime: { protocol, ...settings } });
    protocol.addMethod('ping', () => 'pong');
    assert.deepEqual(await protocol.receive({ jsonrpc: '2.0', id: 1, method: 'ping' }),
      { jsonrpc: '2.0', id: 1, result: 'pong' });
  }
});
