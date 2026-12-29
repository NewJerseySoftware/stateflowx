import { createRuntime, JsonRpcProtocol } from '@stateflowx/runtime';

const protocol = new JsonRpcProtocol();
createRuntime({ transports: [], providers: [] });
createRuntime({ protocol, transports: null, providers: [] });
createRuntime({ protocol, transports: [], providers: null });
createRuntime({ protocol, transports: [{}], providers: [] });
createRuntime({ protocol, transports: [], providers: [{}] });
