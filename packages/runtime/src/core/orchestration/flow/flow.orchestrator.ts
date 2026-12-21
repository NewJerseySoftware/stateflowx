import { RuntimeContext } from '../../runtime/runtime-context.interface.js';

import { logger } from '../../logger/logger.js';

import { ActionBuilder } from '../../flow/actions/action.builder.js';

import { ServiceActionExecutor } from '../../flow/actions/service/service-action.executor.js';

import { ProviderActionExecutor } from '../../flow/actions/provider/provider-action.executor.js';

import { FlowConfig } from '@stateflowx/common';

import { StoreActionExecutor } from '../../flow/actions/store/store-actions.executor.js';

/** Creates one set of action executors per orchestrator and shares them across its flow handlers. */
export class FlowOrchestrator {

    private readonly actionBuilder = new ActionBuilder();

    private readonly serviceActionExecutor: ServiceActionExecutor;

    private readonly providerActionExecutor: ProviderActionExecutor;

    private readonly storeActionExecutor: StoreActionExecutor;

    constructor(
        private readonly runtime: RuntimeContext
    ) {
        this.serviceActionExecutor =
            new ServiceActionExecutor(runtime);

        this.providerActionExecutor =
            new ProviderActionExecutor(runtime);

        this.storeActionExecutor =
            new StoreActionExecutor(runtime);
    }

    /**
     * Registers each route synchronously without building or running its actions.
     * Each invocation ignores prompt arguments, rebuilds the current action
     * list and awaits actions in array order, including disconnected actions.
     *
     * Results are local to the invocation. A repeated ID replaces the prior
     * entry, even when the new result is `undefined`. The last action marked
     * `output` wins; without one the handler resolves to `undefined`.
     * Marking an output does not stop execution. A build or execution error
     * rejects the handler without rolling back earlier effects.
     */
    register(
        flows: FlowConfig[]
    ): void {

        flows.forEach((flow) => {

            this.runtime.prompt(
                flow.route,

                async () => {

                    const actions =
                        await this.actionBuilder.buildActions(
                            flow.actions
                        );

                    const results =
                        new Map<string, unknown>();

                    let flowResult: unknown;

                    for (const action of actions) {

                        let result: unknown;

                        if (action.log) {
                            console.log(
                                '[ACTION EXECUTING]',
                                action.id,
                                action.type
                            );
                        }


                        if (action.type === 'store') {
                            result =
                                await this.storeActionExecutor.execute(
                                    action,
                                    results
                                );
                        }

                        if (action.type === 'service') {

                            result =
                                await this.serviceActionExecutor.execute(
                                    action,
                                    results
                                );
                        }

                        if (action.type === 'provider') {

                            result =
                                await this.providerActionExecutor.execute(
                                    action,
                                    results
                                );
                        }

                        results.set(
                            action.id,
                            result
                        );

                        if (action.output) {
                            flowResult = result;
                        }

                        if (action.log) {
                            console.log(
                                '[ACTION RESULT]',
                                action.id,
                                result
                            );
                        }
                    }

                    logger.info(
                        {
                            flow: flow.name,
                            route: flow.route,
                        },
                        'Flow completed'
                    );
                    return flowResult;
                }
            );

            logger.info(
                {
                    flow: flow.name,
                    route: flow.route,
                },
                'Flow registered'
            );
        });
    }
}