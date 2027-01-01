# Starter Module 0.1

This private ESM example is local, not an npm release. [The module](src/index.ts) registers `starter.echo` and returns its payload unchanged. The host chooses the app; the runtime handles HTTP, dispatch and JSON-RPC IDs. No credentials, store, providers or initialization request are needed.

## Build and test

From a provisioned StateFlowX checkout with TypeScript installed (tested with Node 22.19.0 and npm 11.3.0), build the runtime if missing or stale, then run:

```sh
npm --prefix packages/runtime run build
npm --prefix packages/starter-module test
```

The test command temporarily links the sibling runtime if absent, builds JS and declarations into `dist/`, then runs [one HTTP test](test/echo.test.mjs) on an assigned loopback port and closes the host. Standalone `npm run build` needs the runtime peer available. The package manifest, TypeScript settings, source and test belong to the module.

## Run with the sandbox host

The sibling [host profile](../../stateflowx-sandbox/runtime-host/configs/server-05.mjs), selector, launcher and local `file:` dependencies belong to the host. The profile installs the module through its public entry:

```js
import { JsonRpcProtocol } from '@stateflowx/runtime';
import { StarterModule } from '@stateflowx/starter-module';

export default {
  runtime: { protocol: new JsonRpcProtocol(), store: false },
  apps: [new StarterModule()],
  http: { host: '127.0.0.1', port: 3000 },
};
```

With port 3000 free, enter `stateflowx-sandbox/runtime-host` from the repository root. If the local links are missing in this provisioned host, run `npm install --offline --ignore-scripts --install-links=false --workspaces=false --no-audit --no-fund`. Save the original `settings.config.json`, select `{"config":"server-05.mjs"}` and run `node main.mjs`. In another terminal:

```sh
curl -sS --max-time 5 http://127.0.0.1:3000/rpc \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":16,"method":"starter.echo","params":{"message":"Hello, StateFlowX!"}}'
```

Expected decoded reply:

```json
{"jsonrpc":"2.0","id":16,"result":{"message":"Hello, StateFlowX!"}}
```

Stop your launcher with Ctrl+C and restore the saved selector before starting another profile.

To make your own module, copy this package without `dist/` or `node_modules/`. Rename the folder, package, class and route; replace the handler and adjust the test’s import, path check and expected reply. Build it, update the host’s local dependency, import and `apps` entry, then refresh the host links. No engine or Relay changes are needed.
