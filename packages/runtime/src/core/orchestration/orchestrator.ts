import { RuntimeContext } from '../runtime/runtime-context.interface.js';

import { OrchestrationConfig } from './orchestration.config.js';

import { WorkflowOrchestrator } from './workflow/workflow.orchestrator.js';

import { FlowOrchestrator } from './flow/flow.orchestrator.js';
import { mockFlows } from '../mocks/mock-flow-config.js';

/** Shares one runtime context between the flow and workflow registrars. */
export class Orchestrator {

    private readonly workflowOrchestrator: WorkflowOrchestrator;

    private readonly flowOrchestrator: FlowOrchestrator;

    private readonly useMock = false;

    constructor(
        private readonly runtime: RuntimeContext
    ) {
        this.workflowOrchestrator =
            new WorkflowOrchestrator(runtime);

        this.flowOrchestrator =
            new FlowOrchestrator(runtime);
    }

    /**
     * Installs flow handlers synchronously before workflow handlers without
     * executing them. With the JSON-RPC protocol, the last registration for
     * a route wins. A registration error stops the remaining work without
     * undoing earlier registrations.
     *
     * @param apiKey - Captured by workflows only. A nullish value falls back
     * to the context key at provider dispatch. Flow provider actions read
     * the context key directly.
     */
    register(
        config: OrchestrationConfig,
        apiKey?: string
    ): void {

        if (this.useMock) {

            this.flowOrchestrator.register(
                mockFlows
            );

            return;
        }

        if (config.flows?.length) {
            this.flowOrchestrator.register(
                config.flows
            );
        }

        if (config.workflows?.length) {
            this.workflowOrchestrator.register(
                config.workflows,
                apiKey
            );
        }
    }
}