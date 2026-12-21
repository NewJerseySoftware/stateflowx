import { RuntimeContext } from "./runtime-context.interface.js";

import { Runtime } from "./Runtime.js";

/**
 * Creates a fresh context sharing the runtime's protocol, managers, event bus
 * and optional store. The returned object has no API key or transport list.
 */
export function createRuntimeContext(
    runtime: Runtime
): RuntimeContext {

    return {

        store: runtime.store,

        protocol: runtime.protocol,

        agents: runtime.agents,

        providers: runtime.providers,

        services: runtime.services,

        events: runtime.events,

        execution: runtime.execution,

        /**
         * Forwards the handler unchanged to the runtime's protocol, even when
         * called without the context as receiver. Registration errors propagate.
         */
        prompt(route, handler) {

            runtime.protocol.addMethod(
                route,
                handler
            );

        }

    };

}
