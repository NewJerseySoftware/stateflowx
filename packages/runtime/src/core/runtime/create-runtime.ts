import { randomUUID } from 'crypto';

import { initializeRuntimeCapabilities } from '../init/initialize-runtime-capabilities.js';

import type {
  CreateRuntimeConfig,
  RuntimeFactoryInput,
} from './create-runtime-config.interface.js';

import { normalizeRuntimeConfig } from './normalize-runtime-config.js';

import { RuntimeOptions } from './runtime-options.interface.js';

import { Runtime } from './Runtime.js';

/**
 * Constructs a runtime and runs capability setup before registering a message
 * handler on each supplied transport. Call `await runtime.initialize()` before
 * `await runtime.start()`; the factory calls neither method.
 *
 * @remarks
 * A protocol is required. Each omitted transport or provider list defaults
 * to a fresh empty array. Supplied lists are not copied.
 *
 * Each handler emits `runtime.message.received` with the incoming payload,
 * then awaits the protocol response. It sends any response other than
 * `undefined` to the originating client before emitting `runtime.message.completed`
 * and returning the response. An `undefined` response still produces a completion
 * event. If processing or sending fails, the handler rejects without emitting it.
 *
 * Completion reflects the transport's `send` promise, not client receipt.
 * For HTTP, `send` does nothing and the request uses the handler's return value.
 *
 * @returns The runtime with handlers registered. The factory does not start
 * the transports or register application methods on the protocol.
 *
 * @throws If construction, capability setup or handler registration throws
 * synchronously. Previously registered handlers are not removed.
 */
export function createRuntime(config: RuntimeFactoryInput): Runtime;
/** Keep the full overload last so `Parameters<typeof createRuntime>` retains required lists. */
export function createRuntime(config: CreateRuntimeConfig): Runtime;
export function createRuntime(config: RuntimeFactoryInput): Runtime {

  const options: RuntimeOptions = normalizeRuntimeConfig(config);

  const runtime =
    new Runtime(options);

  initializeRuntimeCapabilities(runtime);

  for (const transport of runtime.transports) {

    transport.onMessage(async (clientId, payload) => {

      runtime.events?.emit({
        id: randomUUID(),
        type: 'runtime.message.received',
        timestamp: Date.now(),
        source: 'transport',
        payload,
      });

      const response = await runtime.protocol.receive(payload);

      if (response !== undefined) {
        await transport.send(clientId, response);
      }

      runtime.events?.emit({
        id: randomUUID(),
        type: 'runtime.message.completed',
        timestamp: Date.now(),
        source: 'runtime',
        payload: response,
      });

      return response;
    });
  }
  return runtime;
}
