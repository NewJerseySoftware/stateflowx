import { Agent } from '@stateflowx/common';

/** Local echo agent whose own name is independent of its registry key. */
export class MockAgent implements Agent {
  name = 'weather-agent';

  /**
   * Resolves with a new success object containing the original payload by
   * reference. The payload property is present even when its value is undefined.
   */
  async execute(payload?: unknown): Promise<unknown> {
    return {
      success: true,
      payload,
    };
  }
}
