/**
 * Workflow shape referenced by `RuntimeInitializationConfig`. Precheck
 * asserts that configuration type but does not inspect its workflows.
 * Registration uses the separate orchestration contract.
 */
export interface WorkflowConfig {
  route: string;
  service: string;
  /** Required here, but optional for initialization and orchestration. */
  provider: string;
  prompt: string;
}