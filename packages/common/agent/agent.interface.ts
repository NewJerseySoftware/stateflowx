/** An executable agent whose input requirements and result shape depend on the implementation. */
export interface Agent {
  /** Agent identity. The runtime manager looks up agents by the separate registration name. */
  name: string;
  /** Optional metadata; the runtime agent manager selects by name, not priority. */
  priority?: number;

  /**
   * Runs with the caller's payload. The manager forwards it without validation
   * or defaults. Although optional here, some implementations require an object.
   * Callers must interpret the resolved value according to the selected agent.
   */
  execute(payload?: unknown): Promise<unknown>;
}
