/**
 * Status values for the local `Execution` record, not a transition sequence.
 * `ExecutionManager` emits only running, completed and failed statuses.
 */
export enum ExecutionState {
  QUEUED = 'queued',
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELED = 'canceled'
}

/**
 * Describes a record with required creation and update times but optional
 * start and completion times. The runtime manager stores and emits the
 * shared `ExecutionContext` instead, which requires a name and start time.
 */
export interface Execution {
  id: string;

  /** The shared manager record uses `parentId` for this relationship. */
  parentExecutionId?: string;

  type: string;

  status: ExecutionState;

  createdAt: number;
  updatedAt: number;

  startedAt?: number;
  completedAt?: number;

  metadata?: Record<string, unknown>;
}
