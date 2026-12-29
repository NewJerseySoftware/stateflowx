import { bootstrapRuntimeHost, JsonRpcProtocol } from '@stateflowx/runtime';
const host = await bootstrapRuntimeHost({
  runtime: { protocol: new JsonRpcProtocol(), store: false },
  apps: [
    {
      register(context) {
        context.prompt('echo', (payload) => payload);
      },
    },
  ],
  http: { port: 0, host: '127.0.0.1' },
  websocket: { port: 0, events: true },
});
const port: number | undefined = host.http?.port;
const address: string | undefined = host.websocket?.address;
const closed: Promise<void> = host.close();
