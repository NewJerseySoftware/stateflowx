import { JsonRpcProtocol } from '@stateflowx/runtime';

export const calls = [];
export default {
  runtime: { protocol: new JsonRpcProtocol() },
  apps: [
    {
      register(context) {
        context.prompt('echo', (payload) => {
          calls.push(payload);
          return payload;
        });
      },
    },
  ],
};
