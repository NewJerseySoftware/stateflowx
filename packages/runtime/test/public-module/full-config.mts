import { createRuntime } from '@stateflowx/runtime';
type Existing = Parameters<typeof createRuntime>[0];
type Port = Existing['transports'][number];
type Provider = Existing['providers'][number];
export function counts(config: Existing) {
  return [config.transports.length, config.providers.length];
}

export function attach(
  protocol: Existing['protocol'],
  provider: Provider
): ReturnType<typeof createRuntime> {
  const port: Port = {
    capabilities: { duplex: false, supportsEvents: false, persistent: false },
    async start() {},
    async stop() {},
    onMessage(handler) {
      void handler('local', {});
    },
    async send() {},
  };
  return createRuntime({ protocol, transports: [port], providers: [provider] });
}
