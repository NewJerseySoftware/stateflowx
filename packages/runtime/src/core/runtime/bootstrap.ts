import { createRuntimeContext } from './create-runtime-context.js';

import { RuntimeApp } from './runtime-app.interface.js';

import { Runtime } from './Runtime.js';


/**
 * Registers applications synchronously in array order. Each call receives a
 * fresh context backed by the same runtime managers, store and protocol.
 * Bootstrap neither initializes nor starts the runtime.
 *
 * @throws A synchronous registration error stops the loop. Earlier registrations
 * remain in place. Bootstrap does not await promises returned by applications.
 */
export function bootstrapRuntime(
    apps: RuntimeApp[],
    runtime: Runtime
) {
    for (const app of apps) {

        app.register(
            createRuntimeContext(runtime)
        );
    }
}
