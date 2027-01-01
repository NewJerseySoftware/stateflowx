import {
  createRuntime,
  JsonRpcProtocol,
  MockProvider,
} from '@stateflowx/runtime';

const protocol = new JsonRpcProtocol();
const providers = [{ name: 'mock', provider: new MockProvider() }];
createRuntime({ protocol });
createRuntime({ protocol, providers });
createRuntime({ protocol, transports: [] });
