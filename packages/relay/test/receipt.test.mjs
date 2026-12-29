import assert from 'node:assert/strict';
import { realpathSync } from 'node:fs';
import test from 'node:test';
import { RelayModule } from '@stateflowx/relay';

const runtimeEntry = new URL(import.meta.resolve('@stateflowx/runtime'));
assert.equal(
  realpathSync(runtimeEntry),
  realpathSync(new URL('../../runtime/dist/index.js', import.meta.url))
);
console.log('Local runtime:', realpathSync(runtimeEntry));
const { bootstrapRuntime, createRuntime, JsonRpcProtocol } =
  await import('@stateflowx/runtime');

test('Relay acknowledges one receipt', { timeout: 5000 }, async () => {
  const protocol = new JsonRpcProtocol();
  const runtime = createRuntime({ protocol, transports: [], providers: [] });
  await runtime.initialize();

  const routes = [];
  const payloads = [];
  const addMethod = protocol.addMethod.bind(protocol);
  protocol.addMethod = (route, handler) => {
    routes.push(route);
    if (route !== 'relay.receive') return addMethod(route, handler);
    return addMethod(route, function (...args) {
      payloads.push(args[0]);
      return handler.apply(this, args);
    });
  };

  bootstrapRuntime([new RelayModule()], runtime);
  await runtime.start();
  const reply = await protocol.receive({
    jsonrpc: '2.0',
    id: 1,
    method: 'relay.receive',
    params: { message: 'hello' },
  });

  assert.deepEqual(routes, ['relay.receive']);
  assert.deepEqual(payloads, [{ message: 'hello' }]);
  assert.deepEqual(reply, {
    jsonrpc: '2.0',
    id: 1,
    result: { received: true },
  });
});
