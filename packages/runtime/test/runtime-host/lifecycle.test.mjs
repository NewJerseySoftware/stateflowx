import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer, connect } from 'node:net';
import test from 'node:test';
import {
  bootstrapRuntimeHost,
  JsonRpcProtocol,
  InMemoryStore,
} from '@stateflowx/runtime';
import WebSocket from 'ws';

const engine = () => ({ protocol: new JsonRpcProtocol() });
async function occupy(port = 0) {
  const server = createServer().listen(port, '127.0.0.1');
  await once(server, 'listening');
  return server;
}
async function release(server) {
  const port = server.address().port;
  const closed = once(server, 'close');
  server.close();
  await closed;
  return port;
}

test('embedded keeps caller resources and application order', async () => {
  const calls = [];
  const store = new InMemoryStore();
  store.close = () => calls.push('close');
  const transport = {
    start() {
      calls.push('start');
    },
    stop() {
      calls.push('stop');
    },
    onMessage(handler) {
      this.receive = handler;
    },
    send(id, data) {
      calls.push([id, data]);
    },
  };
  const transports = Object.freeze([transport]);
  const apps = [1, 2].map((index) => ({
    register() {
      calls.push(index);
    },
  }));
  const host = await bootstrapRuntimeHost({
    runtime: { ...engine(), store, transports },
    apps,
  });
  assert.equal(host.runtime.store, store);
  assert.equal(host.runtime.transports[0], transport);
  assert.equal(host.http, undefined);
  assert.equal(host.websocket, undefined);
  await host.close();
  assert.deepEqual(calls, [1, 2]);
  const other = await bootstrapRuntimeHost({
    runtime: { ...engine(), store: false },
  });
  assert.equal(other.runtime.store, undefined);
  await other.close();
});

test('invalid options and registration errors reject before binding', async () => {
  for (const websocket of [
    null,
    {},
    { port: -1 },
    { port: 65536 },
    { port: 1.1 },
    { port: '1' },
    { port: 0, host: '' },
    { port: 0, events: 1 },
  ]) {
    await assert.rejects(
      bootstrapRuntimeHost({ runtime: engine(), websocket }),
      TypeError
    );
  }
  await assert.rejects(bootstrapRuntimeHost({ runtime: {} }), TypeError);
  const error = new Error('registration');
  const port = await release(await occupy());
  await assert.rejects(
    bootstrapRuntimeHost({
      runtime: engine(),
      http: { port },
      websocket: { port: 0 },
      apps: [
        {
          register() {
            throw error;
          },
        },
      ],
    }),
    (reason) => reason === error
  );
  await release(await occupy(port));
});

test('second bind failure preserves owner; fresh retry closes peers and releases both ports', async () => {
  const blocker = await occupy();
  const http = { port: await release(await occupy()) };
  const websocket = { port: blocker.address().port };
  try {
    await assert.rejects(
      bootstrapRuntimeHost({ runtime: engine(), http, websocket }),
      { code: 'EADDRINUSE', port: websocket.port }
    );
    assert.ok(blocker.listening);
    await release(await occupy(http.port));
  } finally {
    await release(blocker);
  }
  const host = await bootstrapRuntimeHost({
    runtime: engine(),
    http,
    websocket,
  });
  try {
    assert.equal(host.http.port, http.port);
    assert.equal(host.websocket.port, websocket.port);
    const peer = new WebSocket(`ws://127.0.0.1:${websocket.port}`);
    await once(peer, 'open');
    const stalled = connect(http.port, '127.0.0.1');
    await once(stalled, 'connect');
    stalled.write(
      'POST /rpc HTTP/1.1\r\nHost: localhost\r\nExpect: 100-continue\r\nContent-Type: application/json\r\nContent-Length: 8\r\n\r\n'
    );
    const [interim] = await once(stalled, 'data');
    assert.match(interim.toString(), /100 Continue/);
    const closed = [once(peer, 'close'), once(stalled, 'close')];
    await Promise.all([host.close(), host.close(), ...closed]);
    assert.equal((await closed[0])[0], 1001);
  } finally {
    await host.close();
  }
  for (const { port } of [http, websocket]) await release(await occupy(port));
});
