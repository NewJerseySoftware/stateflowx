import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Server } from 'node:net';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { mock } from 'node:test';
import settings from './settings.config.json' with { type: 'json' };

const mode = settings.config.split('.')[0];
const hasHttp = ['http', 'both'].includes(mode);
const hasWs = ['websocket', 'both'].includes(mode);
const loads = new Set();
registerHooks({
  resolve(name, context, next) {
    loads.add(name);
    return next(name, context);
  },
});
const { createClient, http, websocket, jsonRpc } =
  await import('@stateflowx/client');
const { WebSocketEventDispatcher } = await import('@stateflowx/runtime');
const dispatch = mock.method(WebSocketEventDispatcher.prototype, 'dispatch');
const listen = mock.method(Server.prototype, 'listen');
const { default: config } = await import(`./configs/${settings.config}`);
const receive = mock.method(config.runtime.protocol, 'receive');
const execute =
  mode === 'both' &&
  mock.method(config.runtime.providers[0].provider, 'execute');
await import('./main.mjs');
const servers = listen.mock.calls.map((call) => call.this);
assert.equal(servers.length, Number(hasHttp) + Number(hasWs));
for (const server of servers)
  assert.equal(server.address().address, '127.0.0.1');
assert.equal(loads.has('ws'), hasWs);
assert.equal(loads.has('@nestjs/platform-express'), hasHttp);
const events = [];
const replies = [];
const requests = [];
let peer;
const fetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  requests.push(JSON.parse(init.body));
  const response = await fetch(url, init);
  replies.push(await response.clone().json());
  return response;
};
globalThis.WebSocket = class extends WebSocket {
  constructor(url) {
    super(url);
    peer = this;
    this.addEventListener('message', ({ data }) => {
      const frame = JSON.parse(data);
      if (frame.type === 'runtime.event') events.push(frame.payload);
      else replies.push(frame);
    });
  }
  send(data) {
    requests.push(JSON.parse(data));
    super.send(data);
  }
};
const payload = { value: 11 };
if (mode === 'embedded') {
  const message = { jsonrpc: '2.0', id: 11, method: 'echo', params: payload };
  assert.deepEqual(await config.runtime.protocol.receive(message), {
    jsonrpc: '2.0',
    id: 11,
    result: payload,
  });
}
if (hasWs && !hasHttp)
  assert.equal(
    (await fetch(`http://127.0.0.1:${servers[0].address().port}/rpc`)).status,
    426
  );
if (hasHttp) {
  const client = createClient({
    protocol: jsonRpc(),
    transport: http({
      url: `http://127.0.0.1:${servers[0].address().port}/rpc`,
    }),
  });
  await client.connect();
  if (hasWs) {
    assert.deepEqual(
      await client.request('runtime.initialize', {
        providers: [{ name: 'mock', priority: 1 }],
        flows: [
          {
            name: 'test',
            route: 'shared',
            actions: [
              {
                id: 'mock',
                type: 'provider',
                provider: 'mock',
                prompt: 'shared',
                output: true,
              },
            ],
          },
        ],
      }),
      { success: true }
    );
  } else assert.deepEqual(await client.request('echo', payload), payload);
}
if (hasWs) {
  const client = createClient({
    protocol: jsonRpc(),
    transport: websocket({
      url: `ws://127.0.0.1:${servers.at(-1).address().port}`,
    }),
  });
  await client.connect();
  if (hasHttp)
    assert.equal(
      await client.request('shared', {}),
      'Mock response for prompt: "shared"'
    );
  else assert.deepEqual(await client.request('echo', payload), payload);
  await delay(100);
  const closed = once(peer, 'close');
  peer.close();
  await closed;
}
assert.deepEqual(
  replies.map((reply) => reply.id),
  requests.map((request) => request.id)
);
assert.ok(requests.every((request) => request.id != null));
assert.equal(receive.mock.callCount(), mode === 'both' ? 2 : 1);
if (mode === 'both') {
  assert.equal(execute.mock.callCount(), 1);
  assert.equal(
    events.filter(
      (event) =>
        event.type === 'runtime.message.completed' &&
        event.payload.id === requests.at(-1).id
    ).length,
    1
  );
} else {
  assert.deepEqual((await import('./configs/embedded.mjs')).calls, [payload]);
  assert.equal(dispatch.mock.callCount(), 0);
  assert.deepEqual(events, []);
}
for (const server of servers)
  await new Promise((resolve) => server.close(resolve));
console.log(
  `PASS ${mode}: ${servers.length} listeners, ${replies.length} replies, ${events.length} event frames`
);
