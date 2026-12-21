import { AgentConfig } from '@stateflowx/common';

import { Agent } from '@stateflowx/common';

/** Holds local agent implementations under their configured registration names. */
export class AgentManager {

  private readonly agents = new Map<string, Agent>();

  readonly enabled: boolean;

  /**
   * Registers supplied implementations in list order, skipping entries without
   * an agent. Disabled managers skip the entire list. Enabled by default.
   */
  constructor(
    agents: AgentConfig[] = [],
    enabled = true,
  ) {
    this.enabled = enabled;

    if (!this.enabled) return;

    agents.forEach(({ name, agent }) => {
      if (!agent) return;

      this.register(name, agent);
    });
  }


  /**
   * Invokes the named agent once with the original payload, including undefined
   * when omitted. No configuration options or default payload are added.
   *
   * @returns A promise adopting the agent's result or failure. A disabled
   * manager rejects before lookup; an unknown name also rejects.
   */
  async execute(name: string, payload?: unknown): Promise<unknown> {
    if (!this.enabled) {
      throw new Error('Agent manager is disabled.');
    }

    const agent = this.find(name);

    if (!agent) {
      throw new Error(`Agent "${name}" not found`);
    }

    return agent.execute(payload);
  }



  /** Replaces an existing key's implementation without moving its position. */
  private register(name: string, agent: Agent): void {
    this.agents.set(name, agent);
  }



  /** Returns the stored instance for an exact key, or undefined if absent or disabled. */
  find(name: string): Agent | undefined {
    if (!this.enabled) return;

    return this.agents.get(name);
  }



  /**
   * Returns a new array of shared instances in key insertion order, or an empty
   * array when disabled. Different keys can contribute the same instance.
   */
  getAll(): Agent[] {
    if (!this.enabled) return [];

    return [...this.agents.values()];
  }
}
