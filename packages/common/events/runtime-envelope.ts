import { RuntimeEvent } from './runtime-event.js';

/**
 * WebSocket wrapper passed intact to client runtime event handlers.
 * The client checks the outer `type` only. Validate `payload` before using
 * it as a runtime event, including any fields required by the shared type.
 */
export interface RuntimeEnvelope {
  type: 'runtime.event';

  payload: RuntimeEvent;
}
