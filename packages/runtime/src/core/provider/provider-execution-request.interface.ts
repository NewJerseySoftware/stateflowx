/**
 * Request shared by reference across retries and fallback providers.
 * Changes made by one attempt are visible to subsequent attempts.
 */
export interface ProviderExecutionRequest {
  /** Text prepared by the caller, including any workflow data or flow substitutions. */
  prompt: string;
  /** The ADK agent passes this to its model; direct Gemini and OpenAI adapters use environment keys. */
  apiKey?: string;
  /** Workflows also supply the original service result separately from its JSON in the prompt. */
  data?: unknown;
  /** Caller-supplied context forwarded without interpretation by the manager. */
  metadata?: Record<string, unknown>;
}

/** Provider operations invoked by the manager for a registered implementation. */
export interface AgentProvider {
  /**
   * Resolving or omitting this hook counts as success. On failure the manager
   * tries the next provider without retrying the hook on this one.
   */
  precheck?(apiKey?: string): Promise<void>;

  /**
   * Performs one attempt. The manager returns the first resolved string and
   * handles retries and fallback when an attempt throws or rejects.
   */
  execute(request: ProviderExecutionRequest): Promise<string>;
}
