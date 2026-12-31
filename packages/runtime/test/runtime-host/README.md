# Configuration-driven runtime host

Use Node 22.19+ with `dotenv` and `@stateflowx/runtime` installed. Keep this launcher unchanged. Select a trusted local module with `{"config":"server-01.mjs"}` in `settings.config.json`, then restart `node main.mjs`.

```js
import 'dotenv/config';

import settings from './settings.config.json'
  with { type: 'json' };

import { bootstrapRuntimeHost } from '@stateflowx/runtime';

const { default: config } =
  await import(`./configs/${settings.config}`);

const runtime =
  await bootstrapRuntimeHost(config);
```

Example `configs/server-01.mjs`:

```js
import { JsonRpcProtocol, MockProvider, RuntimeInitializeApp } from '@stateflowx/runtime';

export default {
  runtime: {
    protocol: new JsonRpcProtocol(),
    providers: [{ name: 'mock', provider: new MockProvider() }],
  },
  apps: [new RuntimeInitializeApp()],
  http: { port: 3000 },
  websocket: { port: 3001, events: true },
};
```

Omit either listener to disable it, or both for embedded operation. Listeners use `127.0.0.1` unless `host` is supplied. Port `0` requests an available port. HTTP serves `/rpc`. WebSocket events are off unless explicitly enabled. Supply fresh protocol and apps for each independent host. The factory's store defaults and optional lists apply; `store: false` disables storage. No apps are implicit.

Only `bootstrapRuntimeHost` accepts `provider: 'mock'`, `'openai'`, `'gemini'` or `'google-adk'` alongside injected implementations. Each literal creates a fresh instance per entry and host. Unknown strings reject before store creation or binding. For `{ name: 'local', provider: 'mock' }`, precheck with `providers[0].type: 'local'`, initialize by `name: 'local'` and select `provider: 'local'` in actions. Constructor priority is still ignored; initialization sets it by name.

The launcher variable is a handle: `runtime.runtime` is the engine, `runtime.http` and `runtime.websocket` are optional Node TCP address objects (`address`, `family`, `port`). `await runtime.close()` may be repeated. The host closes its own listeners and gives peers 500 ms before destroying remaining connections. Caller-supplied stores, transports and their servers remain caller-owned. The factory installs transport handlers; a failed start cannot roll back caller registrations or app side effects. The library installs no signal handlers.

From the repository root, build the current runtime and client, then run `sh packages/runtime/test/runtime-host/run.sh`. This packs both packages, installs an isolated consumer, runs the launcher through a test-only observer in a fresh child per profile and checks lifecycle and strict types. Settings are written only inside the temporary consumer. Do not run the internal driver in a developer host.
