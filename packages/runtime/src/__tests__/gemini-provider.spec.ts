import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ProviderManager } from '../core/provider/provider.manager.js';

function createProvider() {
  const { GeminiProvider } = jest.requireActual<
    typeof import('../core/provider/providers/gemini.provider.js')
  >('../core/provider/providers/gemini.provider.js');
  return new GeminiProvider();
}

function installDouble() {
  const text = jest.fn(() => '  generated text  ');
  const generateContent = jest.fn(async (_prompt: string) => ({ response: { text } }));
  const getGenerativeModel = jest.fn(() => ({ generateContent }));
  const GoogleGenerativeAI = jest.fn(() => ({ getGenerativeModel }));
  const load = jest.fn(() => ({ GoogleGenerativeAI }));
  jest.doMock('@google/generative-ai', load);
  return { load, GoogleGenerativeAI, getGenerativeModel, generateContent, text };
}

describe('Gemini SDK isolation', () => {
  beforeEach(() => {
    jest.replaceProperty(process, 'env', { ...process.env, GEMINI_API_KEY: 'synthetic-one' });
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    jest.resetModules();
    jest.dontMock('@google/generative-ai');
  });

  it.each(['precheck', 'execute'])('defers loading failures until %s', async method => {
    const failure = new Error('SDK unavailable');
    const load = jest.fn(() => { throw failure; });
    jest.doMock('@google/generative-ai', load);
    const provider = createProvider();
    expect(load).not.toHaveBeenCalled();
    if (method === 'precheck') {
      await expect(provider.precheck()).rejects.toBe(failure);
      expect(console.error).not.toHaveBeenCalled();
    } else {
      await expect(provider.execute({ prompt: 'test' })).rejects.toBe(failure);
      expect(console.error).toHaveBeenCalledWith('Gemini execution failed:', failure);
    }
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('uses fresh clients and current environment keys for ping and generation', async () => {
    const sdk = installDouble();
    const provider = createProvider();
    await expect(provider.precheck()).resolves.toBeUndefined();
    expect(sdk.text).not.toHaveBeenCalled();
    process.env.GEMINI_API_KEY = 'synthetic-two';
    await expect(provider.execute({ prompt: ' exact prompt ', apiKey: 'ignored' }))
      .resolves.toBe('  generated text  ');
    expect(sdk.GoogleGenerativeAI.mock.calls).toEqual([['synthetic-one'], ['synthetic-two']]);
    expect(sdk.GoogleGenerativeAI.mock.instances[0]).not.toBe(sdk.GoogleGenerativeAI.mock.instances[1]);
    expect(sdk.getGenerativeModel.mock.calls).toEqual([
      [{ model: 'gemini-2.5-flash' }], [{ model: 'gemini-2.5-flash' }],
    ]);
    expect(sdk.generateContent.mock.calls).toEqual([['ping'], [' exact prompt ']]);
    expect(sdk.text).toHaveBeenCalledTimes(1);
  });

  it('propagates generation failures and falls back after one check or three executions', async () => {
    jest.useFakeTimers();
    const failure = new Error('generation failed');
    const sdk = installDouble();
    sdk.generateContent.mockRejectedValue(failure);
    const provider = createProvider();
    const request = { prompt: 'test' };
    await expect(provider.precheck()).rejects.toBe(failure);
    expect(console.error).not.toHaveBeenCalled();
    await expect(provider.execute(request)).rejects.toBe(failure);
    expect(console.error).toHaveBeenCalledWith('Gemini execution failed:', failure);
    sdk.generateContent.mockClear();
    const fallback = {
      precheck: jest.fn(async () => {}),
      execute: jest.fn(async (_request: typeof request) => 'fallback'),
    };
    const manager = new ProviderManager([{ name: 'gemini', provider }, { name: 'mock', provider: fallback }]);
    await expect(manager.precheck(undefined, 'gemini')).resolves.toBe(true);
    expect(fallback.precheck).toHaveBeenCalledTimes(1);
    const result = manager.execute('gemini', request);
    await jest.advanceTimersByTimeAsync(1999);
    expect(fallback.execute).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toBe('fallback');
    expect(sdk.generateContent.mock.calls).toEqual([['ping'], ['test'], ['test'], ['test']]);
    expect(fallback.execute).toHaveBeenCalledWith(request);
  });

  it('first loads Gemini when priority selects it after primary retries', async () => {
    jest.useFakeTimers();
    const sdk = installDouble();
    const primary = { execute: jest.fn(async () => { throw new Error('primary failed'); }) };
    const last = { execute: jest.fn(async () => 'unexpected') };
    const manager = new ProviderManager([
      { name: 'first', provider: primary }, { name: 'last', provider: last },
      { name: 'gemini', provider: createProvider() },
    ]);
    manager.setPriority('last', 2);
    manager.setPriority('gemini', 1);
    const result = manager.execute('first', { prompt: 'fallback prompt' });
    await jest.advanceTimersByTimeAsync(1999);
    expect(sdk.load).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toBe('  generated text  ');
    expect(primary.execute).toHaveBeenCalledTimes(3);
    expect(sdk.generateContent.mock.calls).toEqual([['fallback prompt']]);
    expect(last.execute).not.toHaveBeenCalled();
  });
});
