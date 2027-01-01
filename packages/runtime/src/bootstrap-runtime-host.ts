import type { INestApplication } from '@nestjs/common';
import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import type { AddressInfo, Socket } from 'node:net';
import type { WebSocketServer } from 'ws';
import { WebSocketEventDispatcher } from './core/events/dispatchers/ws/websocket-event-dispatcher.js';
import type { ProviderConfig } from './core/provider/provider.config.interface.js';
import { GeminiProvider } from './core/provider/providers/gemini.provider.js';
import { GoogleAdkProvider } from './core/provider/providers/google-adk.provider.js';
import { MockProvider } from './core/provider/providers/mock-provider.provider.js';
import { OpenAIProvider } from './core/provider/providers/openai.provider.js';
import { bootstrapRuntime } from './core/runtime/bootstrap.js';
import type { RuntimeFactoryInput } from './core/runtime/create-runtime-config.interface.js';
import { createRuntime } from './core/runtime/create-runtime.js';
import type { RuntimeApp } from './core/runtime/runtime-app.interface.js';
import type { StoreConfig } from './core/store/store-config.interface.js';
import type { Store } from './core/store/store-interface.js';
import { StoreFactory } from './core/store/store.factory.js';
import { HttpTransport } from './core/transport/http/http.transport.js';
import { WebSocketTransport } from './core/transport/ws/ws.transport.js';
import { HttpRuntimeModule } from './http-runtime.module.js';

interface Listener {
  port: number;
  host?: string;
}

type HostProvider = Omit<ProviderConfig, 'provider'> & {
  provider: ProviderConfig['provider'] | 'openai' | 'gemini' | 'mock' | 'google-adk';
};

interface HostOptions {
  runtime: Omit<RuntimeFactoryInput, 'store' | 'providers'> & {
    providers?: HostProvider[];
    store?: RuntimeFactoryInput['store'] | StoreConfig;
  };
  apps?: RuntimeApp[];
  http?: Listener;
  websocket?: Listener & { events?: boolean };
}

interface RuntimeHost {
  runtime: ReturnType<typeof createRuntime>;
  http?: AddressInfo;
  websocket?: AddressInfo;
  close(): Promise<void>;
}

function resolveProvider(
  provider: HostProvider['provider'],
  index: number
): ProviderConfig['provider'] {
  if (typeof provider !== 'string') return provider;
  switch (provider) {
    case 'openai': return new OpenAIProvider();
    case 'gemini': return new GeminiProvider();
    case 'mock': return new MockProvider();
    case 'google-adk': return new GoogleAdkProvider();
    default: throw new TypeError(`Invalid runtime.providers[${index}].provider`);
  }
}

function isDescription(value: Store | StoreConfig): value is StoreConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('Invalid runtime.store');
  }
  const methods = ['get', 'insert', 'set', 'has', 'delete', 'clear'] as const;
  if (methods.every((key) => typeof Reflect.get(value, key) === 'function')) {
    return false;
  }
  if (methods.some((key) => key in value) || 'close' in value) {
    throw new TypeError('Incomplete runtime.store implementation');
  }
  if (value.type === 'memory') return true;
  if (value.type !== 'mysql' || !('password' in value)) {
    throw new TypeError('Invalid runtime.store description');
  }
  const { host, database, user, password, port, table, connectionLimit } = value;
  if (
    ![host, database, user].every((field) => typeof field === 'string' && field.trim()) ||
    typeof password !== 'string' || !password ||
    (port !== undefined && (!Number.isInteger(port) || port < 1 || port > 65535)) ||
    (table !== undefined && (typeof table !== 'string' || !/^[a-zA-Z0-9_]+$/.test(table))) ||
    (connectionLimit !== undefined && (!Number.isSafeInteger(connectionLimit) || connectionLimit < 1))
  ) {
    throw new TypeError('Invalid MySQL store configuration');
  }
  return true;
}

function validate(options: HostOptions) {
  const protocol = options.runtime?.protocol;
  if (
    typeof protocol?.receive !== 'function' ||
    typeof protocol.addMethod !== 'function'
  ) {
    throw new TypeError('runtime.protocol is required');
  }
  for (const name of ['http', 'websocket'] as const) {
    const listener = options[name];
    if (listener === undefined) continue;
    if (
      !Number.isInteger(listener?.port) ||
      listener.port < 0 ||
      listener.port > 65535
    ) {
      throw new TypeError(`${name}.port must be an integer from 0 to 65535`);
    }
    if (
      listener.host !== undefined &&
      (typeof listener.host !== 'string' || !listener.host.trim())
    ) {
      throw new TypeError(`${name}.host must be a nonempty address`);
    }
  }
  if (
    options.websocket?.events !== undefined &&
    typeof options.websocket.events !== 'boolean'
  ) {
    throw new TypeError('websocket.events must be boolean');
  }
}

async function bind(
  server: Server,
  listener: Listener,
  sockets: Set<Socket>,
  readiness: Server | WebSocketServer = server
) {
  server.on('connection', (socket) => {
    sockets.add(socket);
    socket.once('close', () => sockets.delete(socket));
  });
  server.listen(listener.port, listener.host ?? '127.0.0.1');
  await once(readiness, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string')
    throw new Error('Expected a TCP address');
  return address;
}

/**
 * Registers applications in order and starts one runtime before binding any
 * requested listeners. Omit both listeners for embedded use. Ports may be zero;
 * hosts default to IPv4 loopback. WebSocket events require `events: true`.
 *
 * @returns The runtime, actual `http` and/or `websocket` TCP addresses, and
 * an idempotent `close()` that awaits shutdown and disconnects owned peers.
 * @remarks Supply fresh protocol and application instances for independent hosts.
 * Supplied transports receive factory handlers, but they, their network servers
 * and supplied stores remain caller-owned. Store descriptions are initialized
 * before binding and closed by the host. Startup failure closes owned resources
 * only; it cannot undo caller registrations or other application side effects.
 */
export async function bootstrapRuntimeHost(
  options: HostOptions
): Promise<RuntimeHost> {
  validate(options);
  const { runtime: input, apps = [], http, websocket } = options;
  const providers = input.providers?.map(({ name, provider, ...fields }, index) => ({
    ...fields,
    name,
    provider: resolveProvider(provider, index),
  }));
  const transports =
    input.transports === undefined ? [] : [...input.transports];
  const sockets = new Set<Socket>();
  let app: INestApplication | undefined;
  let upgrade: Server | undefined;
  let peers: WebSocketServer | undefined;
  let closing: Promise<void> | undefined;
  let ownedStore: Store | undefined;

  async function shutdown() {
    const pending: Promise<unknown>[] = [];
    if (upgrade?.listening) {
      pending.push(once(upgrade, 'close'));
      upgrade.close();
    }
    if (peers) {
      pending.push(once(peers, 'close'));
      peers.close();
      for (const peer of peers.clients) peer.close(1001);
    }
    if (app) pending.push(app.close());
    const deadline = setTimeout(() => {
      for (const socket of sockets) socket.destroy();
    }, 500);
    try {
      const results = await Promise.allSettled(pending);
      const failure = results.find((result) => result.status === 'rejected');
      if (failure) throw failure.reason;
    } finally {
      clearTimeout(deadline);
      await ownedStore?.close?.();
    }
  }

  try {
    let store = input.store;
    if (store !== undefined && store !== false && isDescription(store)) {
      ownedStore = await StoreFactory.create(store);
      if (!ownedStore) throw new Error('Store factory returned no store');
      store = ownedStore;
    }
    if (http) {
      const { NestFactory } = await import('@nestjs/core');
      app = await NestFactory.create(HttpRuntimeModule, {
        cors: true,
        abortOnError: false,
      });
      transports.push(app.get(HttpTransport));
    }
    if (websocket) {
      const { WebSocketServer } = await import('ws');
      upgrade = createServer((_, response) => response.writeHead(426).end());
      peers = new WebSocketServer({ server: upgrade });
      transports.push(new WebSocketTransport(peers));
    }
    const runtime = createRuntime({ ...input, providers, store, transports });
    if (peers && websocket?.events) {
      runtime.addEventDispatcher(new WebSocketEventDispatcher(peers));
    }
    bootstrapRuntime(apps, runtime);
    await runtime.initialize();
    await runtime.start();
    const host: RuntimeHost = {
      runtime,
      close: () => (closing ??= shutdown()),
    };
    if (app && http) {
      await app.init();
      host.http = await bind(app.getHttpServer(), http, sockets);
    }
    if (upgrade && websocket)
      host.websocket = await bind(upgrade, websocket, sockets, peers);
    return host;
  } catch (error) {
    await shutdown().catch(() => {
      console.warn('Runtime host cleanup failed after startup error');
    });
    throw error;
  }
}
