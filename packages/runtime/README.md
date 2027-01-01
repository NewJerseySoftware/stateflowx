# @stateflowx/runtime

StateFlowX Runtime hosts JavaScript application modules and runs workflows made of connected service, provider and store actions. It supports JSON-RPC over HTTP and WebSocket, with runtime events over WebSocket.

**[Run the standalone host example](https://github.com/bws9000/runtime-host-stateflowx-example)** to try a greeting without credentials or a database. To start a host in your own Node.js project, follow the steps below.

## Start an HTTP host

This example uses the host API introduced in 0.8.0. It runs on Node.js 22.19.0 with ES modules.

```sh
npm install @stateflowx/runtime
```

Save the following as `main.mjs`.

```js
import { bootstrapRuntimeHost, JsonRpcProtocol } from '@stateflowx/runtime';

const greeting = {
  register(context) {
    context.prompt('greeting.hello', ({ name }) => ({
      message: `Hello, ${name}!`,
    }));
  },
};

const host = await bootstrapRuntimeHost({
  runtime: { protocol: new JsonRpcProtocol(), store: false },
  apps: [greeting],
  http: { host: '127.0.0.1', port: 3000 },
});

process.once('SIGINT', () => host.close());
process.once('SIGTERM', () => host.close());
```

Run `node main.mjs`. In a second terminal, call the method.

```sh
curl -sS --max-time 5 http://127.0.0.1:3000/rpc \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"greeting.hello","params":{"name":"World"}}'
```

```json
{ "jsonrpc": "2.0", "id": 1, "result": { "message": "Hello, World!" } }
```

The app registers its method at startup, so this request needs no client initialization. Stop the host with **Ctrl+C** before starting another host on port 3000. In tests, use `await host.close()` in a `finally` block.

## Accept client-defined workflows

For dynamic routes, register `RuntimeInitializeApp`. The following alternative `main.mjs` starts an HTTP and WebSocket host with a mock provider. It needs no API key.

```js
import {
  bootstrapRuntimeHost,
  JsonRpcProtocol,
  RuntimeInitializeApp,
} from '@stateflowx/runtime';

const host = await bootstrapRuntimeHost({
  runtime: {
    protocol: new JsonRpcProtocol(),
    store: { type: 'memory' },
    providers: [{ name: 'mock', provider: 'mock' }],
    services: [],
    execution: {
      enabled: true,
      events: { enabled: true },
      artifacts: { enabled: false },
    },
  },
  apps: [new RuntimeInitializeApp()],
  http: { host: '127.0.0.1', port: 3000 },
  websocket: { port: 3001, events: true },
});

process.once('SIGINT', () => host.close());
process.once('SIGTERM', () => host.close());
```

Start this version with `node main.mjs`. Check the mock provider from another terminal.

```sh
curl -sS --max-time 5 http://127.0.0.1:3000/rpc \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":2,"method":"runtime.precheck","params":{"providers":[{"type":"mock"}]}}'
```

Expect `"result":{"success":true}`. A successful precheck confirms availability for this check. The client still needs to register its flow.

1. Call `client.connect()` and check that `client.precheck(config)` resolves with `success: true`.
2. Send `client.request('runtime.initialize', config)` and check the acknowledgment before continuing.
3. Call the registered route with `client.request(route)`. WebSocket clients can also receive runtime events, including `runtime.message.completed`.

Use trusted client configurations during local development. A client can define services the host will call. Keep credentials on the host and restrict access before exposing a host to other users.

## Configure providers

The [server-04 profile](https://github.com/bws9000/runtime-host-stateflowx-example/blob/main/configs/server-04.mjs) registers all four built-in providers. The `name` identifies the registration and `provider` selects the implementation.

```js
const providers = [
  { name: 'openai', provider: 'openai' },
  { name: 'gemini', provider: 'gemini' },
  { name: 'mock', provider: 'mock' },
  { name: 'google-adk', provider: 'google-adk' },
];
```

Pass this array as `runtime.providers` to `bootstrapRuntimeHost`. You can also supply provider instances. The synchronous `createRuntime` API expects implementations rather than host configuration strings.

The client can set priorities, and a provider action can request a provider by name. For example, an action that specifies `gemini` can run even when OpenAI has first priority during precheck. If execution fails, another provider may handle the request. Check the host logs to see which provider ran. A mock response is useful for testing but contains no live analysis.

For Gemini or OpenAI, supply `GEMINI_API_KEY` or `OPENAI_API_KEY` in the host environment before startup. The standalone host loads a local `.env` file. Keep that file out of Git. Live prechecks and requests may incur charges.

## Connect a service to a provider

The following client configuration illustrates a weather workflow for **server-04** with Gemini configured. The mock-only host above does not include Gemini. Install `@stateflowx/client` in the client project.

```js
import { createClient, defineConfig, gemini, http, jsonRpc } from '@stateflowx/client';

const config = defineConfig({
  protocol: jsonRpc(),
  transport: http({ url: 'http://localhost:3000/rpc' }),
  providers: [gemini({ priority: 1 })],
  services: [{
    name: 'weather',
    type: 'http',
    method: 'GET',
    url: 'https://api.open-meteo.com/v1/forecast?latitude=40.7357&longitude=-74.1724&current_weather=true',
  }],
  flows: [{
    name: 'Weather Analysis',
    route: 'weather.execute',
    actions: [
      {
        id: 'weather-service',
        type: 'service',
        service: 'weather',
        outputConnectors: [{ actionId: 'weather-provider' }],
      },
      {
        id: 'weather-provider',
        type: 'provider',
        provider: 'gemini',
        prompt: 'Summarize the current conditions from {{weather-service}}.',
        output: true,
      },
    ],
  }],
});

const client = createClient(config);
await client.connect();

const check = await client.precheck(config);
if (check?.success !== true) throw new Error('Provider precheck failed');

const ready = await client.request('runtime.initialize', config);
if (ready?.success !== true) throw new Error('Runtime initialization failed');

const summary = await client.request('weather.execute');
console.log(summary);
```

The service fetches current conditions. Its connector sends the result to `weather-provider`. The prompt references the source action by ID, and `output: true` exposes the provider response to the caller. Validate generated text before treating it as structured data.

## Actions and storage

| Action | Role |
| --- | --- |
| `service` | Calls a registered service. One connected input is passed directly. Multiple inputs form an object keyed by source action ID. |
| `provider` | Sends a prompt to a provider and can include results from earlier actions. |
| `store` | Reads or changes state using `get`, `set`, `delete` or `clear`. |

The host selects the storage implementation. In `bootstrapRuntimeHost`, set `runtime.store` as follows.

| Setting | Behavior |
| --- | --- |
| Omitted or `{ type: 'memory' }` | In-memory state that lasts for the runtime’s lifetime. |
| `false` | Storage disabled, as in the greeting example. |
| MySQL configuration | Persistent state in a configured MySQL database. |
| Existing store instance | The caller manages the instance’s lifecycle. |

For MySQL, pass a descriptor like this as `runtime.store` in the host. Supply the connection settings through the host environment.

```js
const store = {
  type: 'mysql',
  host: process.env.MYSQL_HOST ?? 'localhost',
  port: Number(process.env.MYSQL_PORT ?? 3306),
  database: process.env.MYSQL_DATABASE,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  table: process.env.MYSQL_TABLE ?? 'stateflowx_store',
};
```

The asynchronous host initializes the configured store before listening. Closing the host closes stores it created. An injected store remains the caller’s responsibility.

To save the weather response, add `outputConnectors: [{ actionId: 'save-result' }]` to the provider action and append this action to the flow.

```js
const saveResult = {
  id: 'save-result',
  type: 'store',
  operation: 'set',
  key: 'weather:last-result',
};
```

The incoming connector supplies the value. The same action works with memory or MySQL. Switching stores requires no database credentials in the flow.

## Compatibility and examples

Existing service-to-provider definitions using `workflows` remain available for compatibility. Use `flows` and `actions` for new applications. When calling `createRuntime` directly, omit unused capability lists or pass empty arrays. Avoid `null`.

- [Runtime host quick start](https://github.com/bws9000/runtime-host-stateflowx-example)
- [Angular client](https://github.com/bws9000/stateflowx-client-demo)
- [React client](https://github.com/bws9000/react-stateflowx-demo)
- [StateFlowX source](https://github.com/NewJerseySoftware/stateflowx)

StateFlowX Runtime is experimental and under active development.
