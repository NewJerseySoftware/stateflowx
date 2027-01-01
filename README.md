# StateFlowX

StateFlowX is a JavaScript and TypeScript toolkit for running workflows over HTTP and WebSocket. You can expose a JavaScript function as a JSON-RPC method or connect services, AI providers and storage in a workflow.

[Runtime host quick start](https://github.com/bws9000/runtime-host-stateflowx-example) · [Runtime guide](packages/runtime/README.md) · [Client guide](packages/client/README.md)

## Run your first method

The standalone host example runs with Node.js and npm. The greeting needs no database, API key or client application.

```sh
git clone https://github.com/bws9000/runtime-host-stateflowx-example.git
cd runtime-host-stateflowx-example
npm ci
```

In the cloned host, set `settings.config.json` to the greeting profile.

```json
{ "config": "server-06.mjs" }
```

Run `npm start`. In a second terminal, send a request.

```sh
curl -sS --max-time 5 http://127.0.0.1:3000/rpc \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"greeting.hello","params":{"name":"World"}}'
```

Expected response

```json
{ "jsonrpc": "2.0", "id": 1, "result": { "message": "Hello, World!" } }
```

## How the greeting works

The host loads this [application module](https://github.com/bws9000/runtime-host-stateflowx-example/blob/main/apps/greeting.mjs) at startup.

```js
export default {
  register(context) {
    context.prompt('greeting.hello', ({ name }) => ({
      message: `Hello, ${name}!`,
    }));
  },
};
```

The runtime passes the request parameters to the handler and wraps its return value in a JSON-RPC response. Try changing the message in `apps/greeting.mjs`, restarting the host and repeating the request.

## Choose how to build

| Goal | Start here |
| --- | --- |
| Expose a method you wrote | Register a local module in the host’s `apps` array. The greeting profile uses HTTP on port 3000. |
| Run a workflow defined by a client | Switch to `server-04.mjs` and restart. This profile accepts HTTP requests on port 3000 and WebSocket requests and events on port 3001. |
| Embed the runtime in your own Node.js project | Follow the [runtime package guide](packages/runtime/README.md) to start a host with `bootstrapRuntimeHost`. |

For example, a weather client can register an HTTP service, connect its output to a provider action and call `weather.execute`. The host supplies the provider implementations and storage. Credentials stay on the host.

The [standalone example](https://github.com/bws9000/runtime-host-stateflowx-example) includes a mock provider check you can run before configuring live providers.

## Packages

| Package | Purpose |
| --- | --- |
| [@stateflowx/runtime](https://www.npmjs.com/package/@stateflowx/runtime) | Hosts application modules, executes flows and streams runtime events. |
| [@stateflowx/client](https://www.npmjs.com/package/@stateflowx/client) | Configures workflows and sends requests from JavaScript or TypeScript. |
| [@stateflowx/common](https://www.npmjs.com/package/@stateflowx/common) | Provides shared types and contracts. |

## Client examples

- [Angular weather client](https://github.com/bws9000/stateflowx-client-demo)
- [React client](https://github.com/bws9000/react-stateflowx-demo)

StateFlowX is experimental and under active development. [Apache License 2.0](LICENSE).
