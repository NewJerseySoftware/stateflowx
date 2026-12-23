import assert from 'node:assert/strict';
import { createRequire, registerHooks } from 'node:module';

const attempts = [];
const blocked = new Error('MySQL driver resolution blocked');
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'mysql2' || specifier.startsWith('mysql2/')) {
      attempts.push(specifier);
      throw blocked;
    }
    return next(specifier, context);
  },
});

const require = createRequire(import.meta.url);
const isBlocked = error => error === blocked;
await assert.rejects(import('mysql2'), isBlocked);
assert.throws(() => require('mysql2/promise'), isBlocked);
assert.deepEqual(attempts, ['mysql2', 'mysql2/promise']);
console.log('PASS: ESM and CommonJS controls', attempts);
attempts.length = 0;

const runtimePackage = await import('@stateflowx/runtime').catch(error => {
  console.error('Root import failed; driver attempts:', attempts);
  throw error;
});
const { MySqlStore, StoreFactory, InMemoryStore, JsonRpcProtocol,
  createRuntime, bootstrapRuntime } = runtimePackage;
assert.deepEqual(attempts, []);
console.log('Exports:', Object.keys(runtimePackage).join(','));

const store = await StoreFactory.create();
assert.ok(store instanceof InMemoryStore);
assert.ok(await StoreFactory.create({ type: 'memory' }) instanceof InMemoryStore);
assert.equal(await StoreFactory.create(false), undefined);

const entry = import.meta.resolve('@stateflowx/runtime');
const { PingPongApp } = await import(new URL('./examples/ping-pong/ping-pong.app.js', entry));
const protocol = new JsonRpcProtocol();
const runtime = createRuntime({ protocol, transports: [], store });
await runtime.initialize();
bootstrapRuntime([new PingPongApp()], runtime);
await runtime.start();
const reply = await protocol.receive({ jsonrpc: '2.0', method: 'ping', id: 1 });
assert.equal(typeof reply.result.time, 'number');
assert.deepEqual(reply, {
  jsonrpc: '2.0', id: 1, result: { message: 'pong', counter: 0, time: reply.result.time },
});

const config = { type: 'mysql', host: 'localhost', database: 'test', user: 'test', password: '' };
assert.throws(() => new MySqlStore({ ...config, table: 'bad-name' }), {
  message: 'Invalid MySQL store table name: "bad-name"',
});
assert.deepEqual(attempts, []);
console.log('PASS: root, memory, disabled store, PingPong and invalid table: zero attempts');

assert.throws(() => new MySqlStore(config), isBlocked);
assert.deepEqual(attempts, ['mysql2/promise']);
await assert.rejects(StoreFactory.create(config), isBlocked);
assert.deepEqual(attempts, ['mysql2/promise', 'mysql2/promise']);
console.log('PASS: synchronous constructor failure and factory rejection', attempts);
