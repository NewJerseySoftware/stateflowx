import {
    ServiceAction,
} from '@stateflowx/common';

import {
    RuntimeContext,
} from '../../../runtime/runtime-context.interface.js';

/** Resolves a flow's service actions against the runtime's current service registry. */
export class ServiceActionExecutor {
    constructor(
        private readonly runtime: RuntimeContext
    ) { }

    /**
     * Looks up the service before resolving inputs. An unavailable service
     * or missing source entry rejects the call without invoking the service.
     *
     * @param results - Prior results by action ID. The orchestrator, not
     * this executor, records the returned value under the current action ID.
     * @returns A promise that adopts the service result or rejects if the
     * service throws or its promise rejects.
     */
    async execute(
        action: ServiceAction,
        results: Map<string, unknown>
    ): Promise<unknown> {
        const service =
            this.runtime.services.get(
                action.service
            );

        if (!service) {
            throw new Error(
                `Service not found: ${action.service}`
            );
        }

        const input =
            this.resolveInput(
                action,
                results
            );

        return service.execute(input);
    }

    /**
     * Returns `undefined` for no connectors, the original value for one,
     * or a new object keyed by source ID for several. Values are not cloned.
     * A present `undefined` is valid; an absent ID throws synchronously.
     */
    private resolveInput(
        action: ServiceAction,
        results: Map<string, unknown>
    ): unknown {
        const connectors =
            action.inputConnectors ?? [];

        if (connectors.length === 0) {
            return undefined;
        }

        if (connectors.length === 1) {
            const actionId =
                connectors[0].actionId;

            if (!results.has(actionId)) {
                throw new Error(
                    `Input not available: ${actionId}`
                );
            }

            return results.get(actionId);
        }

        const input:
            Record<string, unknown> = {};

        for (const connector of connectors) {
            if (
                !results.has(connector.actionId)
            ) {
                throw new Error(
                    `Input not available: ${connector.actionId}`
                );
            }

            input[connector.actionId] =
                results.get(connector.actionId);
        }

        return input;
    }
}