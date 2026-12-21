
import { Runtime } from '../runtime/Runtime.js';

/**
 * Returns without reading the runtime or creating an artifact registry.
 * The execution capability hook does not call this function.
 */
export function initializeExecutionArtifacts(
  runtime: Runtime,
): void {
  //
  // TODO: Initialize artifact registry
}
