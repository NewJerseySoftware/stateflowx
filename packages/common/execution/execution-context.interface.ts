/**
 * Mutable execution record shared by the runtime manager and its listeners.
 * The manager updates the same object on completion or failure. Copy the
 * fields during delivery to retain the state observed at that point.
 */
export interface ExecutionContext {
  id: string;

  /** Caller-supplied relationship; parent status changes do not cascade. */
  parentId?: string;

  type: 'flow' | 'workflow' | 'service' | 'provider';

  name: string;

  /** Start time in milliseconds since the Unix epoch. */
  startedAt: number;

  /** Time of the latest completion or failure in epoch milliseconds. */
  completedAt?: number;

  status: 'running' | 'completed' | 'failed';
}
