import { RuntimeContext } from './runtime-context.interface.js';

/** An application that installs handlers on a runtime during bootstrap. */
export interface RuntimeApp {
  /**
   * Complete registration before returning. Bootstrap does not wait for
   * asynchronous setup, but handlers installed with `runtime.prompt` may
   * return promises when the protocol invokes them later.
   */
  register(runtime: RuntimeContext): void;
}
