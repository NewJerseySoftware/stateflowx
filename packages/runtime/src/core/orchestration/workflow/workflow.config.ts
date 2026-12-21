/** Describes a prompt route that runs a service before requesting a provider response. */
export interface WorkflowConfig {
  /** Prompt registration key and workflow execution name. */
  route: string;
  /** Registry name looked up when the handler runs, not during registration. */
  service: string;
  /**
   * First provider to try. Omission, an empty name or `default` delegates
   * selection to the provider manager. Other providers can run on failure.
   */
  provider?: string;
  /** Text preceding the DATA section containing the JSON-serialized service result. */
  prompt: string;
}