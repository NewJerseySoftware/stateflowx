import assert from 'node:assert/strict';
import { once } from 'node:events';
import { registerHooks } from 'node:module';
import { createServer, Server } from 'node:net';
import test from 'node:test';
import driver from './driver.cjs';

let resolutions = 0;
registerHooks({
  resolve(name, context, next) {
    if (name === 'mysql2' || name.startsWith('mysql2/')) {
      resolutions++;
      assert.equal(name, 'mysql2/promise');
      return { shortCircuit: true, url: new URL('./driver.cjs', import.meta.url).href };
    }
    return next(name, context);
  },
});
const { bootstrapRuntimeHost, JsonRpcProtocol, InMemoryStore, StoreFactory } =
  await import('@stateflowx/runtime');
const mysql = Object.freeze({
  type: 'mysql', host: 'fixture.invalid', port: 3307, database: 'test',
  user: 'test', password: 'fixture', table: 'records', connectionLimit: 4,
});
const start = (settings, listeners = {}) => bootstrapRuntimeHost(Object.freeze({
  runtime: Object.freeze({ protocol: new JsonRpcProtocol(), ...settings }), ...listeners,
}));
async function listen(port = 0) {
  const server = createServer().listen(port, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

test('default, disabled and independent factory memory stores', async (context) => {
  const factory = context.mock.method(StoreFactory, 'create');
  const store = Object.freeze({ type: 'memory' });
  const hosts = [];
  context.after(() => Promise.all(hosts.map(host => host.close())));
  for (const input of [{}, { store: undefined }, { store }, { store }]) {
    const host = await start(input);
    hosts.push(host);
    const actual = host.runtime.store;
    assert.equal(await actual.has('key'), false);
    await actual.set('key', 42);
    assert.equal(await actual.get('key'), 42);
  }
  const disabled = await start({ store: false });
  hosts.push(disabled);
  assert.equal(disabled.runtime.store, undefined);
  assert.equal(factory.mock.callCount(), 2);
  assert.equal(resolutions, 0);
});

test('structural store stays caller-owned on success and failure', async () => {
  const memory = new InMemoryStore();
  let lifecycleCalls = 0;
  const store = Object.freeze({ type: 'mysql',
    ...Object.fromEntries(['get','set','insert','has','delete','clear'].map(key =>
      [key, memory[key].bind(memory)])),
    initialize() { lifecycleCalls++; }, async close() { lifecycleCalls++; },
  });
  const host = await start({ store });
  assert.equal(host.runtime.store, store);
  await host.close();
  await assert.rejects(start({ store }, { apps: [{ register: assert.fail }] }));
  await store.set('alive', true);
  assert.equal(lifecycleCalls, 0);
  assert.equal(await store.get('alive'), true);
  assert.equal(resolutions, 0);
});

test('invalid input rejects before allocation or bind', async (context) => {
  const bind = context.mock.method(Server.prototype, 'listen', () => { throw new Error('unexpected bind'); });
  const factory = context.mock.method(StoreFactory, 'create');
  for (const store of [null, true, {}, { type: 'other' }, { type: 'memory', get() {} },
    { type: 'mysql' }, ...[{ password: undefined }, { password: '' }, { port: 0 },
      { table: 'bad-name' }, { user: '' }, { database: null }, { host: 1 },
      { connectionLimit: -1 }].map(fields => ({ ...mysql, ...fields }))]) {
    await assert.rejects(start({ store }, { http: { port: 0 } }), TypeError);
  }
  await assert.rejects(start({ store: mysql }, { websocket: { port: -1 } }), TypeError);
  assert.equal(bind.mock.callCount(), 0);
  assert.equal(factory.mock.callCount(), 0);
  assert.equal(resolutions, 0);
});

test('one initialized pool precedes binding and closes once', async (context) => {
  const factory = context.mock.method(StoreFactory, 'create');
  const bind = context.mock.method(Server.prototype, 'listen');
  driver.initialize = async () => {
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(bind.mock.callCount(), 0);
  };
  const host = await start({ store: mysql }, { http: { port: 0 } });
  context.after(() => host.close());
  delete driver.initialize;
  assert.equal(factory.mock.callCount(), 1);
  assert.equal(driver.pools.length, 1);
  const [pool] = driver.pools;
  const { type, table, ...options } = mysql;
  assert.deepEqual(pool.options, { ...options, waitForConnections: true, queueLimit: 0 });
  assert.equal(pool.statements.length, 1);
  assert.match(pool.statements[0], /CREATE TABLE IF NOT EXISTS `records`/);
  assert.equal(host.runtime.store.type, type);
  assert.equal(bind.mock.callCount(), 1);
  const closing = host.close();
  assert.equal(host.close(), closing);
  await closing;
  await host.close();
  assert.equal(pool.ends, 1);
  (await listen(host.http.port)).close();
});

test('factory closes once and preserves initialization failure before bind (GAP-014)', async (context) => {
  const failure = new Error('initialization');
  const bind = context.mock.method(Server.prototype, 'listen', () => { throw new Error('unexpected bind'); });
  driver.initialize = () => { throw failure; };
  context.after(() => delete driver.initialize);
  await assert.rejects(start({ store: mysql }, { http: { port: 0 } }), error => error === failure);
  assert.equal(bind.mock.callCount(), 0);
  assert.equal(driver.pools.at(-1).ends, 1);
});

test('second bind failure closes pool and releases first port', async (context) => {
  const owner = await listen();
  context.after(() => owner.close());
  const probe = await listen();
  const port = probe.address().port;
  probe.close();
  await once(probe, 'close');
  await assert.rejects(start({ store: mysql }, {
    http: { port }, websocket: { port: owner.address().port },
  }), { code: 'EADDRINUSE' });
  assert.equal(driver.pools.at(-1).ends, 1);
  assert.equal(owner.listening, true);
  (await listen(port)).close();
});

test('cleanup rejection is observable without masking startup failure', async (context) => {
  const failure = new Error('registration');
  const cleanup = new Error('cleanup');
  driver.cleanup = () => { throw cleanup; };
  context.after(() => delete driver.cleanup);
  await assert.rejects(start({ store: mysql }, {
    apps: [{ register() { throw failure; } }],
  }), error => error === failure);
  assert.equal(driver.pools.at(-1).ends, 1);
  const host = await start({ store: mysql });
  await assert.rejects(host.close(), error => error === cleanup);
  assert.equal(driver.pools.at(-1).ends, 1);
});
