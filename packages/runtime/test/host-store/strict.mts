import {
  bootstrapRuntimeHost, createRuntime, JsonRpcProtocol, type Store, type StoreConfig,
} from '@stateflowx/runtime';

const protocol = new JsonRpcProtocol();
const memory = { type: 'memory' } as const;
const mysql: StoreConfig = {
  type: 'mysql', host: 'local', database: 'test', user: 'test', password: 'fixture',
};
async function start(store: Store | StoreConfig | false | undefined) {
  const host = await bootstrapRuntimeHost({ runtime: { protocol, store } });
  const resolved: Store | undefined = host.runtime.store;
  await host.close();
  return resolved;
}
await bootstrapRuntimeHost({ runtime: { protocol, store: { type: 'memory' } } });
await start(mysql);
// @ts-expect-error The synchronous factory still requires a concrete store.
createRuntime({ protocol, store: memory });
// @ts-expect-error MySQL requires connection settings.
await bootstrapRuntimeHost({ runtime: { protocol, store: { type: 'mysql' } } });
