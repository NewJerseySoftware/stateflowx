import { AgentManager } from "../agent/agent-manager.js";

import { WebSocketEventDispatcher } from "../events/dispatchers/ws/websocket-event-dispatcher.js";

import { RuntimeEventBus } from "../events/runtime-event-bus.js";

import { ProviderManager } from "../provider/provider.manager.js";

import { ServiceManager } from "../service/service.manager.js";

import { InMemoryStore } from "../store/in-memory.store.js";

import { Store } from "../store/store-interface.js";

import { Transport } from "../transport/transport.interface.js";

import { ExecutionManager } from "./execution/execution-manager.js";

import { RuntimeEventDispatcher } from "./runtime-event-dispatcher.interface.js";

import { RuntimeOptions } from "./runtime-options.interface.js";


/**
 * Holds the managers, protocol and event bus shared by runtime applications.
 * Host lifecycle calls are separate from application registration and the
 * `runtime.initialize` RPC method.
 */
export class Runtime {

    private initialized = false;

    private started = false;

    readonly store?: Store;

    readonly transports: Transport[];

    readonly protocol;

    readonly events;

    readonly execution;

    readonly providers;

    readonly services;

    readonly agents;

    private readonly dispatchers: RuntimeEventDispatcher[] = [];

    /**
     * Retains the supplied transports and protocol. Omitting the store creates
     * an in-memory store; passing `false` leaves the runtime without a store.
     *
     * The execution manager uses its own defaults: it starts enabled and does
     * not receive the runtime store or the flags in `options.execution`.
     */
    constructor(options: RuntimeOptions) {

        this.store =
            options.store === false
                ? undefined
                : options.store ?? new InMemoryStore();

        this.transports = options.transports;

        this.protocol = options.protocol;

        this.events =
            options.events ?? new RuntimeEventBus();

        this.providers =
            new ProviderManager(options.providers ?? []);

        this.services =
            new ServiceManager(options.services ?? []);

        this.agents =
            new AgentManager(options.agents ?? []);

        this.execution =
            new ExecutionManager();

    }


    /**
     * Subscribes dispatchers in the private list before marking the runtime
     * initialized. `addEventDispatcher` subscribes directly, so this pass does
     * not register those listeners again. Later calls do nothing.
     */
    async initialize(): Promise<void> {

        if (this.initialized) {
            return;
        }

        for (const dispatcher of this.dispatchers) {

            this.events.on('*', async event => {
                await dispatcher.dispatch(event);
            });

        }

        this.initialized = true;
    }

    /**
     * Marks an initialized runtime as started. Repeated calls have no effect.
     * This method does not start transports or wait for client connections.
     *
     * @returns A promise that rejects if initialization has not completed.
     */
    async start(): Promise<void> {

        if (!this.initialized) {
            throw new Error('Runtime has not been initialized.');
        }

        if (this.started) {
            return;
        }

        this.started = true;

    }

    /**
     * Subscribes immediately to all runtime events, even before initialization.
     * Each call adds a listener, including repeated calls with the same dispatcher.
     * The event bus does not wait for dispatch or handle its rejection.
     */
    addEventDispatcher(dispatcher: WebSocketEventDispatcher) {
        this.events?.on(
            '*',

            async (event) => {
                await dispatcher.dispatch(event);
            }
        );
    }

}