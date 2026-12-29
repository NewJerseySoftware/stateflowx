/**
 * Package entry point for runtime construction, application bootstrap and
 * integrations. `createRuntime` installs transport handlers but does not
 * initialize or start the runtime. `bootstrapRuntime` registers applications
 * synchronously. Installed handlers may return promises. The shared logger
 * is not re-exported here.
 *
 * @example
 * ```ts
 * import type { RuntimeApp, RuntimeContext } from '@stateflowx/runtime';
 * const echo: RuntimeApp = {
 *   register(context: RuntimeContext) {
 *     context.prompt('external.echo', payload => payload);
 *   },
 * };
 * ```
 */
export * from './core/runtime/create-runtime.js';

export * from './core/runtime/runtime-app-init.js';

export * from './core/transport/ws/ws.transport.js';

export * from './core/runtime/bootstrap.js';
export type { RuntimeApp } from './core/runtime/runtime-app.interface.js';
export type { RuntimeContext } from './core/runtime/runtime-context.interface.js';

export * from './core/provider/providers/gemini.provider.js';

export * from './core/provider/providers/openai.provider.js';

export * from './core/provider/providers/google-adk.provider.js';

export * from './core/provider/providers/mock-provider.provider.js';

export * from './core/agent/google-adk-agent.js';

export * from './core/transport/http/http.transport.js';

export * from './core/protocol/json-rpc/json-rpc.protocol.js';

export * from './core/protocol/protocol.interface.js';

export * from './http/bootstrap-http-runtime.js';

export { bootstrapRuntimeHost } from './bootstrap-runtime-host.js';

export * from './core/events/dispatchers/ws/websocket-event-dispatcher.js';

export * from './core/events/runtime-event.js';

export * from './core/store/store-interface.js';

export * from './core/store/store-config.interface.js';

export * from './core/store/store.factory.js';

export * from './core/store/in-memory.store.js';

export * from './core/store/mysql.store.js';
