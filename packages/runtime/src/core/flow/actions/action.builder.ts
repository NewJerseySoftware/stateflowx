import { FlowAction } from "@stateflowx/common";


/** Converts outgoing flow connections into the inputs read by action executors. */
export class ActionBuilder {

    /**
     * Validates target IDs before deriving any inputs. An unknown output
     * target rejects the promise. Existence checks do not enforce unique
     * IDs, detect cycles or ensure a source runs before its consumer.
     *
     * @returns Shallow action copies in declaration order. Each copy gets
     * a new input list, replacing any supplied inputs. Each matching source
     * contributes once in array order, even if it names the target twice.
     */
    async buildActions(
        actions: FlowAction[]
    ): Promise<FlowAction[]> {



        for (const action of actions) {

            for (const connector of action.outputConnectors ?? []) {

                const targetExists = actions.some(
                    target => target.id === connector.actionId
                );

                if (!targetExists) {
                    throw new Error(
                        `Action "${action.id}" connects to unknown action "${connector.actionId}".`
                    );
                }
            }
        }

        

        const builtActions = actions.map((action) => {

            const inputConnectors = actions
                .filter((sourceAction) =>
                    sourceAction.outputConnectors?.some(
                        (connector) =>
                            connector.actionId === action.id
                    )
                )
                .map((sourceAction) => ({
                    actionId: sourceAction.id
                }));

            return {
                ...action,
                inputConnectors
            } as FlowAction;
        });

        return builtActions;
    }
}