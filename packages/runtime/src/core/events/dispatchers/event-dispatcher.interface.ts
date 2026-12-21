import { RuntimeEvent } from '../runtime-event.js';

/** Accepts a runtime event before any transport envelope is added. */
export interface EventDispatcher {
  /**
   * For WebSocket broadcasts, resolves after the send calls return, not on
   * client receipt. Serialization or synchronous send failures reject the
   * promise. Runtime event emission does not surface that rejection to callers.
   */
  dispatch(event: RuntimeEvent): Promise<void>;
}
