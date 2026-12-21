/**
 * Shared description of the event inside a runtime envelope. This type
 * requires an ID, timestamp and source, but workflow events can arrive
 * without them. Check received values before relying on those fields.
 */
export interface RuntimeEvent {
  id: string;
  type: string;
  timestamp: number;
  source: string;
  /** Event-specific data, distinct from the envelope's payload containing this event. */
  payload?: unknown;
  metadata?: Record<string, unknown>;
}
