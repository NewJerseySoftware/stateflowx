import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire, registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

const modes = ['precheck', 'execute'];
const mode = process.argv[2];
if (!mode) {
  for (const firstUse of modes) {
    const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url), firstUse], {
      stdio: 'inherit', timeout: 20000,
    });
    if (child.error) throw child.error;
    if (child.status !== 0) process.exitCode = 1;
  }
} else {
  assert.ok(modes.includes(mode));
  await probe(mode);
}

async function probe(firstUse) {
  const sdk = '@google/generative-ai';
  const blocked = new Error('Gemini SDK resolution blocked');
  const isBlocked = error => error === blocked;
  const attempts = [];
  registerHooks({
    resolve(specifier, context, next) {
      if (specifier === sdk || specifier.startsWith(`${sdk}/`)) {
        attempts.push(specifier);
        throw blocked;
      }
      return next(specifier, context);
    },
  });
  await assert.rejects(import(`${sdk}/probe`), isBlocked);
  assert.throws(() => createRequire(import.meta.url)(sdk), isBlocked);
  assert.deepEqual(attempts, [`${sdk}/probe`, sdk]);
  console.log(firstUse, 'PASS: ESM and CommonJS controls');
  attempts.length = 0;

  function check(phase) {
    console.log(firstUse, phase, 'SDK attempts:', attempts.length);
    assert.deepEqual(attempts, []);
  }
  const runtimePackage = await import('@stateflowx/runtime').catch(error => {
    console.error(firstUse, 'root import failed:', attempts);
    throw error;
  });
  check('root');
  console.log('Exports:', Object.keys(runtimePackage).join(','));
  const { GeminiProvider, MockProvider, JsonRpcProtocol, createRuntime,
    bootstrapRuntime, RuntimeInitializeApp } = runtimePackage;
  const calls = [];
  class ObservedMock extends MockProvider {
    precheck(...args) {
      calls.push('precheck');
      return super.precheck(...args);
    }
    execute(request) {
      calls.push('execute');
      return super.execute(request);
    }
  }
  const gemini = new GeminiProvider();
  check('construction');
  const protocol = new JsonRpcProtocol();
  const runtime = createRuntime({ protocol, transports: [], providers: [
    { name: 'gemini', provider: gemini }, { name: 'mock', provider: new ObservedMock() },
  ] });
  await runtime.initialize();
  bootstrapRuntime([new RuntimeInitializeApp()], runtime);
  await runtime.start();
  check('registration and startup');

  const route = 'probe.mock';
  const config = {
    providers: [{ type: 'mock', name: 'mock', priority: 1 }],
    flows: [{ name: 'Smoke', route, actions: [
      { id: 'mock-call', type: 'provider', provider: 'mock', prompt: 'stateflowx-smoke', output: true },
    ] }],
  };
  async function rpc(id, method, params, result) {
    const reply = await protocol.receive({ jsonrpc: '2.0', id, method, params });
    assert.deepEqual(reply, { jsonrpc: '2.0', id, result });
    check(method);
  }
  await rpc(1, 'runtime.precheck', config, { success: true });
  assert.deepEqual(calls, ['precheck']);
  await rpc(2, 'runtime.initialize', config, { success: true });
  await rpc(3, route, {}, 'Mock response for prompt: "stateflowx-smoke"');
  assert.deepEqual(calls, ['precheck', 'execute']);

  await assert.rejects(firstUse === 'precheck' ? gemini.precheck() :
    gemini.execute({ prompt: 'probe' }), isBlocked);
  assert.deepEqual(attempts, [sdk]);
  console.log(firstUse, 'PASS: first use rejected with guard sentinel; SDK attempts:', attempts.length);
}
