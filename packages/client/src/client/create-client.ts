import { JSONRPCClient, JSONRPCResponse } from 'json-rpc-2.0';

import { StateFlowXConfig } from '../config/stateflowx-config.interface.js';

import { RuntimeEnvelope } from '@stateflowx/common';

/** JSON-RPC operations and transport callbacks for one client instance. */
export interface ClientApi {
  /**
   * HTTP resolves without network activity. For WebSocket, await one connect
   * call before making requests. Calls during opening can create more sockets;
   * calls while marked connected return without waiting for RPC setup.
   */
  connect(): Promise<void>;

  /** Calls `runtime.precheck` with the supplied parameters, not the factory config. */
  precheck<TResponse = unknown>(params?: unknown): Promise<TResponse>;

  /**
   * Sends a method and its parameters without validating the result type.
   * WebSocket requests reject before RPC setup. Closing the socket does not
   * reject requests already awaiting responses.
   */
  request<TResponse, TParams = unknown>(
    method: string,
    params?: TParams
  ): Promise<TResponse>;

  /**
   * WebSocket handlers receive the same parsed envelope in registration order,
   * not just its payload. Registrations accumulate and survive reconnection.
   * A synchronous throw skips later handlers. HTTP ignores registration.
   */
  onRuntimeEvent(handler: (event: unknown) => void): void;

  /** Runs on WebSocket open before RPC setup, not on HTTP. Await connect for readiness. */
  onConnect(handler: () => void): void;

  /** Runs on WebSocket close before socket and RPC references are cleared. HTTP ignores it. */
  onDisconnect(handler: () => void): void;
}

/**
 * Selects an HTTP or WebSocket client without connecting or initializing the runtime.
 *
 * @throws Synchronously for an unsupported protocol or transport type.
 */
export function createClient(config: StateFlowXConfig): ClientApi {


  if (config.protocol.type !== 'json-rpc') {
    throw new Error(`Unsupported protocol: ${config.protocol.type}`);
  }


  if (config.transport.type === 'http') {
    return {
      async connect() {
        return Promise.resolve();
      },

      /**
       * Posts a JSON-RPC request with a fresh UUID. Reads the body regardless
       * of HTTP status. Empty text, invalid JSON and truthy RPC errors reject;
       * otherwise the result is read without matching the response ID.
       */
      async request<TResponse, TParams = unknown>(
        method: string,
        params?: TParams
      ): Promise<TResponse> {
        const response = await fetch(config.transport.url, {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
          },

          body: JSON.stringify({
            jsonrpc: '2.0',
            method,
            params,
            id: crypto.randomUUID(),
          }),
        });

        const text = await response.text();

        if (!text) {
          throw new Error('Empty HTTP response from StateFlowX runtime');
        }

        const json = JSON.parse(text);

        if (json.error) {
          throw new Error(json.error.message ?? 'JSON-RPC error');
        }

        return json.result as TResponse;
      },

      async precheck<TResponse = unknown>(
        params?: unknown
      ): Promise<TResponse> {
        return this.request<TResponse>('runtime.precheck', params);
      },

      onConnect(): void {
        // HTTP transport is connectionless
      },

      onDisconnect(): void {
        // HTTP transport is connectionless
      },

      onRuntimeEvent(handler: (event: unknown) => void): void {
        // HTTP transport does not support runtime event streaming.
        // This method is intentionally a no-op
      }
    };
  }

  if (config.transport.type === 'websocket') {
    const runtimeEventHandlers: Array<(event: unknown) => void> = [];

    const connectHandlers: Array<() => void> = [];

    const disconnectHandlers: Array<() => void> = [];

    let socket: WebSocket | null = null;

    let rpc: JSONRPCClient | null = null;

    let connected = false;

    return {
      /**
       * Installs RPC and message handling after open callbacks return. A socket
       * error rejects a pending connection; close alone does not settle it.
       * A throwing open or close callback interrupts the remaining steps.
       */
      async connect(): Promise<void> {
        if (connected) {
          return;
        }

        socket = new WebSocket(config.transport.url);

        await new Promise<void>((resolve, reject) => {
          socket!.addEventListener('open', () => {
            connected = true;

            connectHandlers.forEach((handler) => handler());

            resolve();
          });

          socket!.addEventListener('close', () => {
            connected = false;

            disconnectHandlers.forEach((handler) => handler());

            socket = null;

            rpc = null;
          });

          socket!.addEventListener('error', (err) => {
            reject(err);
          });
        });

        rpc = new JSONRPCClient((request) => {
          if (!socket || socket.readyState !== WebSocket.OPEN) {
            throw new Error('WebSocket is not connected');
          }

          socket.send(JSON.stringify(request));

          return Promise.resolve();
        });

        socket.addEventListener('message', (event: MessageEvent<string>) => {
          /** Non-event frames go directly to RPC. Parsing and receive errors escape this listener. */
          const parsed = JSON.parse(event.data);

          // runtime event stream
          if (
            typeof parsed === 'object' &&
            parsed !== null &&
            'type' in parsed &&
            parsed.type === 'runtime.event'
          ) {
            const envelope = parsed as RuntimeEnvelope;

            runtimeEventHandlers.forEach((handler) => handler(envelope));

            return;
          }

          rpc!.receive(parsed as JSONRPCResponse | JSONRPCResponse[]);
        });
      },

      async request<TResponse, TParams = unknown>(
        method: string,
        params?: TParams
      ): Promise<TResponse> {
        if (!rpc) {
          throw new Error('Client is not connected. Call connect() first.');
        }

        return rpc.request(method, params) as Promise<TResponse>;
      },

      async precheck<TResponse = unknown>(
        params?: unknown
      ): Promise<TResponse> {
        if (!rpc) {
          throw new Error('Client is not connected. Call connect() first.');
        }

        return rpc.request('runtime.precheck', params) as Promise<TResponse>;
      },

      onConnect(handler: () => void): void {
        connectHandlers.push(handler);
      },

      onDisconnect(handler: () => void): void {
        disconnectHandlers.push(handler);
      },

      onRuntimeEvent(handler: (event: unknown) => void): void {
        runtimeEventHandlers.push(handler);
      },
    };
  }

  throw new Error(`Unsupported transport: ${config.transport.type}`);
}
