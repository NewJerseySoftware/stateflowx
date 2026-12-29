import {
  JsonRpcProtocol,
  MockProvider,
  RuntimeInitializeApp,
} from '@stateflowx/runtime';

export default {
  runtime: {
    protocol: new JsonRpcProtocol(),
    providers: [{ name: 'mock', provider: new MockProvider() }],
  },
  apps: [new RuntimeInitializeApp()],
  http: { port: 0 },
  websocket: { port: 0, events: true },
};
