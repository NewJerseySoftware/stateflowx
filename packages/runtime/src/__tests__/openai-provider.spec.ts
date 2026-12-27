import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ProviderManager } from '../core/provider/provider.manager.js';

function createProvider() {
  const { OpenAIProvider } = jest.requireActual<
    typeof import('../core/provider/providers/openai.provider.js')
  >('../core/provider/providers/openai.provider.js');
  return new OpenAIProvider();
}

function installDouble() {
  const create = jest.fn(async (_body: { model: string; input: string }) => ({ output_text: ' exact ' }));
  const OpenAI = jest.fn((_options: { apiKey: string }) => ({ responses: { create } }));
  const load = jest.fn(() => ({ __esModule: true, default: OpenAI }));
  jest.doMock('openai', load);
  return { load, OpenAI, create };
}

describe('OpenAI SDK isolation', () => {
  beforeEach(() => {
    jest.replaceProperty(process, 'env', { ...process.env, OPENAI_API_KEY: 'synthetic-one' });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    jest.resetModules();
    jest.dontMock('openai');
  });

  it.each(['precheck', 'execute'])('defers SDK failures until %s', async method => {
    const failure = new Error('SDK unavailable');
    const load = jest.fn(() => { throw failure; });
    jest.doMock('openai', load);
    const provider = createProvider();
    expect(load).not.toHaveBeenCalled();
    const result = method === 'precheck' ? provider.precheck() : provider.execute({ prompt: 'test' });
    await expect(result).rejects.toBe(failure);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('creates fresh clients with current keys and preserves inputs and outputs', async () => {
    const sdk = installDouble();
    const provider = createProvider();
    await expect(provider.precheck()).resolves.toBeUndefined();
    process.env.OPENAI_API_KEY = 'synthetic-two';
    await expect(provider.execute({ prompt: ' exact prompt ', apiKey: 'ignored' })).resolves.toBe(' exact ');
    sdk.create.mockResolvedValueOnce({ output_text: '' });
    await expect(provider.execute({ prompt: 'again' })).resolves.toBe('');
    expect(sdk.OpenAI.mock.calls).toEqual([
      [{ apiKey: 'synthetic-one' }], [{ apiKey: 'synthetic-two' }], [{ apiKey: 'synthetic-two' }],
    ]);
    expect(new Set(sdk.OpenAI.mock.instances).size).toBe(3);
    expect(sdk.create.mock.calls).toEqual([
      [{ model: 'gpt-5', input: 'ping' }], [{ model: 'gpt-5', input: ' exact prompt ' }],
      [{ model: 'gpt-5', input: 'again' }],
    ]);
  });

  it.each(['construction', 'request'])('propagates the original %s error from both methods', async stage => {
    const sdk = installDouble();
    const failure = new Error(stage);
    if (stage === 'construction') sdk.OpenAI.mockImplementation(() => { throw failure; });
    else sdk.create.mockRejectedValue(failure);
    const provider = createProvider();
    await expect(provider.precheck()).rejects.toBe(failure);
    await expect(provider.execute({ prompt: 'test' })).rejects.toBe(failure);
  });

  it('falls back after one failed check or three executions one second apart', async () => {
    jest.useFakeTimers();
    const sdk = installDouble();
    sdk.create.mockRejectedValue(new Error('request failed'));
    const fallback = { precheck: jest.fn(async () => {}), execute: jest.fn(async () => 'fallback') };
    const manager = new ProviderManager([
      { name: 'openai', provider: createProvider() }, { name: 'mock', provider: fallback },
    ]);
    await expect(manager.precheck(undefined, 'openai')).resolves.toBe(true);
    expect(sdk.create).toHaveBeenCalledTimes(1);
    expect(fallback.precheck).toHaveBeenCalledTimes(1);
    sdk.create.mockClear();
    const result = manager.execute('openai', { prompt: 'test' });
    await jest.advanceTimersByTimeAsync(999);
    expect(sdk.create).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1000);
    expect(sdk.create).toHaveBeenCalledTimes(2);
    expect(fallback.execute).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toBe('fallback');
    expect(sdk.create).toHaveBeenCalledTimes(3);
    expect(fallback.execute).toHaveBeenCalledTimes(1);
  });

  it('loads OpenAI only after primary exhaustion, in fallback priority order', async () => {
    jest.useFakeTimers();
    const sdk = installDouble();
    const primary = { execute: jest.fn(async () => 'primary') };
    const last = { execute: jest.fn(async () => 'unexpected') };
    const manager = new ProviderManager([
      { name: 'first', provider: primary }, { name: 'last', provider: last },
      { name: 'openai', provider: createProvider() },
    ]);
    manager.setPriority('last', 2);
    manager.setPriority('openai', 1);
    const request = { prompt: 'fallback prompt' };
    await expect(manager.execute('first', request)).resolves.toBe('primary');
    expect(sdk.load).not.toHaveBeenCalled();
    primary.execute.mockClear().mockRejectedValue(new Error('primary failed'));
    const result = manager.execute('first', request);
    await jest.advanceTimersByTimeAsync(1999);
    expect(sdk.load).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toBe(' exact ');
    expect(primary.execute).toHaveBeenCalledTimes(3);
    expect(sdk.create.mock.calls).toEqual([[{ model: 'gpt-5', input: request.prompt }]]);
    expect(last.execute).not.toHaveBeenCalled();
  });
});
