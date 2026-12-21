import { Runtime } from '../runtime/Runtime.js';

/**
 * Rechecks the constructed manager's enabled state, not the configuration
 * flags. A missing or disabled manager returns early. The enabled path
 * leaves the manager and its event bus unchanged and skips artifact setup.
 */
export function initializeExecution(
  runtime: Runtime,
): void {
  if (!runtime.execution?.enabled) {
    return;
  }
}
