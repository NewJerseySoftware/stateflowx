import { bootstrapRuntimeHost, createRuntime, JsonRpcProtocol } from '@stateflowx/runtime';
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

const injected = { async execute() { return 'custom'; } };
const configured = await bootstrapRuntimeHost({
  runtime: {
    protocol: new JsonRpcProtocol(),
    providers: [
      { name: 'local', provider: 'mock', priority: 2 },
      { name: 'first', provider: 'openai' },
      { name: 'second', provider: 'gemini' },
      { name: 'third', provider: 'google-adk' },
      { name: 'external', provider: injected },
    ],
  },
});
await configured.close();

type HostInput = Parameters<typeof bootstrapRuntimeHost>[0]['runtime'];
type HostProvider = NonNullable<HostInput['providers']>[number]['provider'];
type FactoryProvider = Parameters<typeof createRuntime>[0]['providers'][number]['provider'];
type Reject<Invalid extends false> = Invalid;
type UnknownRejected = Reject<'unknown' extends HostProvider ? true : false>;
type FactoryRejectsStrings = Reject<'mock' extends FactoryProvider ? true : false>;
