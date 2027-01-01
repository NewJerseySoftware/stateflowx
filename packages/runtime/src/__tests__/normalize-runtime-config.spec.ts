import { describe, expect, it } from '@jest/globals';
import { JsonRpcProtocol } from '../core/protocol/json-rpc/json-rpc.protocol.js';
import { MockProvider } from '../core/provider/providers/mock-provider.provider.js';
import { normalizeRuntimeConfig } from '../core/runtime/normalize-runtime-config.js';

describe('runtime capability defaults', () => {
  it('allocates independent lists without modifying the input', () => {
    const config = Object.freeze({ protocol: new JsonRpcProtocol() });
    const first = normalizeRuntimeConfig(config);
    const second = normalizeRuntimeConfig(config);
    expect(first.transports).toEqual([]);
    expect(first.providers).toEqual([]);
    expect(first.transports).not.toBe(first.providers);
    expect(first.transports).not.toBe(second.transports);
    expect(first.providers).not.toBe(second.providers);
    first.providers.push({ name: 'mock', provider: new MockProvider() });
    expect(second.providers).toEqual([]);
  });

  it('retains explicit arrays, including empty lists', () => {
    const protocol = new JsonRpcProtocol();
    const providers = [{ name: 'mock', provider: new MockProvider() }];
    const config = { protocol, transports: [], providers };
    const options = normalizeRuntimeConfig(config);
    expect(options.transports).toBe(config.transports);
    expect(options.providers).toBe(providers);
    const empty = { protocol, transports: [], providers: [] };
    expect(normalizeRuntimeConfig(empty).providers).toBe(empty.providers);
  });
});
