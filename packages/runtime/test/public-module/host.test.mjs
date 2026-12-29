import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bootstrapRuntime,
  createRuntime,
  JsonRpcProtocol,
  MockProvider,
} from '@stateflowx/runtime';

const request = { jsonrpc: '2.0', id: 1, method: 'echo', params: { value: 7 } };
const reply = { jsonrpc: '2.0', id: 1, result: { value: 7 } };

async function startEcho(runtime) {
  const calls = [];
  await runtime.initialize();
  const app = {
    register(context) {
      context.prompt('echo', (payload) => {
        calls.push(payload);
        return payload;
      });
    },
  };
  bootstrapRuntime([app], runtime);
  await runtime.start();
  return calls;
}

function port(name, registrations) {
  return {
    capabilities: { duplex: false, supportsEvents: false, persistent: false },
    async start() {},
    async stop() {},
    onMessage(handler) {
      registrations.push(name);
      this.receive = handler;
    },
    sent: [],
    async send(client, payload) {
      this.sent.push({ client, payload });
    },
  };
}

test('protocol alone supports a single correlated echo and isolated storage', async () => {
  const config = Object.freeze({ protocol: new JsonRpcProtocol() });
  const runtime = createRuntime(config);
  const other = createRuntime({ protocol: new JsonRpcProtocol() });
  assert.notEqual(runtime.transports, other.transports);
  assert.deepEqual(runtime.transports, []);
  assert.equal(runtime.store.type, 'memory');
  assert.equal(other.store.type, 'memory');
  await runtime.store.set('key', 7);
  assert.equal(await other.store.has('key'), false);
  const calls = await startEcho(runtime);
  assert.deepEqual(await config.protocol.receive(request), reply);
  assert.deepEqual(calls, [{ value: 7 }]);
});

test('providers without transports still execute', async () => {
  const runtime = createRuntime({
    protocol: new JsonRpcProtocol(),
    providers: [{ name: 'mock', provider: new MockProvider() }],
    store: false,
  });
  assert.deepEqual(runtime.transports, []);
  assert.equal(runtime.store, undefined);
  assert.equal(
    await runtime.providers.execute('mock', { prompt: 'hello' }),
    'Mock response for prompt: "hello"'
  );
});

test('transport without providers sends one reply to the originating client', async () => {
  const registrations = [];
  const transport = port('only', registrations);
  const runtime = createRuntime({
    protocol: new JsonRpcProtocol(),
    transports: [transport],
  });
  const calls = await startEcho(runtime);
  assert.deepEqual(registrations, ['only']);
  assert.deepEqual(await transport.receive('client', request), reply);
  assert.deepEqual(transport.sent, [{ client: 'client', payload: reply }]);
  assert.deepEqual(calls, [{ value: 7 }]);
});

test('null is not a request for capability defaults', () => {
  const protocol = new JsonRpcProtocol();
  assert.throws(
    () => createRuntime({ protocol, transports: null, providers: [] }),
    TypeError
  );
  assert.throws(
    () => createRuntime({ protocol, transports: [], providers: null }),
    TypeError
  );
});

test('explicit arrays retain registration order and identity', async () => {
  const registrations = [];
  const transports = [
    port('second', registrations),
    port('first', registrations),
  ];
  const providers = ['second', 'first'].map((name) => ({
    name,
    provider: {
      async execute() {
        return name;
      },
    },
  }));
  const runtime = createRuntime({
    protocol: new JsonRpcProtocol(),
    transports,
    providers,
  });
  assert.equal(runtime.transports, transports);
  assert.deepEqual(registrations, ['second', 'first']);
  assert.equal(
    await runtime.providers.execute(undefined, { prompt: 'test' }),
    'second'
  );
  const empty = createRuntime({
    protocol: new JsonRpcProtocol(),
    transports: [],
    providers: [],
  });
  const calls = await startEcho(empty);
  assert.deepEqual(await empty.protocol.receive(request), reply);
  assert.equal(calls.length, 1);
});
