import { RuntimeContext, RuntimeApp } from '../../runtime/index.js';

/** Registers `relay-ops.prompt` on the supplied runtime's protocol. */
export class RelayOpsApp implements RuntimeApp {
  /**
   * The handler rejects non-object or null parameters and requires a string
   * `prompt`. It forwards only that string, without trimming or rejecting
   * empty input, in the provider request.
   *
   * The manager must have a `gemini` registration. If execution fails, the
   * manager can try other providers. The handler returns the manager's result
   * or propagates its rejection.
   */
  register(runtime: RuntimeContext) {
    runtime.prompt('relay-ops.prompt', async (payload: unknown) => {
      if (
        typeof payload !== 'object' ||
        payload === null ||
        !('prompt' in payload) ||
        typeof payload.prompt !== 'string'
      ) {
        throw new Error('Invalid payload');
      }

      return runtime.providers.execute('gemini', { prompt: payload.prompt });
    });
  }
}
