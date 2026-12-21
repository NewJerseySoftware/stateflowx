/**
 * Event shared by reference with runtime listeners. Only `type` is required.
 * Transport message events include an ID, source and timestamp, but workflow
 * events can omit all three. WebSocket dispatch wraps the event without
 * supplying missing fields.
 */
export interface RuntimeEvent {
  id?: string;

  /**
   * The bus emits this name and then `*`. A literal `*` reaches wildcard
   * listeners twice. Without an `error` listener, emitting `error` throws
   * synchronously before wildcard delivery.
   */
  type: string;

  source?: string;

  workflow?: string;

  service?: string;

  provider?: string;

  agent?: string;

  payload?: unknown;

  error?: string;

  /** For `workflow.started`, contains the workflow route and execution ID. */
  metadata?: Record<string, unknown>;

  timestamp?: number;
}
