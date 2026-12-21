import { Runtime } from '../runtime/Runtime.js';

import { initializeExecution } from './initialize-execution.js';

/**
 * Calls the execution setup hook only when the constructed manager is enabled.
 * This synchronous step does not mark the runtime as initialized.
 */
export function initializeRuntimeCapabilities(
  runtime: Runtime,
): void {

  if (runtime.execution?.enabled) {
    initializeExecution(runtime);
  }

}
