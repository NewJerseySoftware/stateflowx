import { afterEach, describe, expect, it, jest } from '@jest/globals';

const loadProvider = () => jest.requireActual<
  typeof import('../core/provider/providers/google-adk.provider.js')
>('../core/provider/providers/google-adk.provider.js').GoogleAdkProvider;

describe('Google ADK execution', () => {
  afterEach(() => {
    jest.resetModules();
    jest.dontMock('@google/adk');
  });

  it('defers an unavailable SDK until a valid execution', async () => {
    const unavailable = new Error('ADK unavailable');
    const loadSdk = jest.fn(() => { throw unavailable; });
    jest.doMock('@google/adk', loadSdk);

    const GoogleAdkProvider = loadProvider();
    const { GoogleADKAgent } = jest.requireActual<
      typeof import('../core/agent/google-adk-agent.js')
    >('../core/agent/google-adk-agent.js');
    const agent = new GoogleADKAgent('probe');
    const provider = new GoogleAdkProvider();
    await provider.precheck();
    await expect(agent.execute()).rejects.toThrow(/prompt/);
    expect(loadSdk).not.toHaveBeenCalled();

    await expect(provider.execute({ prompt: 'probe' })).rejects.toBe(unavailable);
    expect(loadSdk).toHaveBeenCalledTimes(1);
  });

  it('uses independent runners and returns the first text of the last model reply', async () => {
    const runners = new Set<object>();
    class InMemoryRunner {
      async *runEphemeral() {
        runners.add(this);
        yield { author: 'model', content: { parts: [{ text: 'earlier' }] } };
        yield { author: 'model', content: { parts: [{ text: 'answer' }, { text: 'extra' }] } };
        yield { author: 'user', content: { parts: [{ text: 'ignored' }] } };
      }
    }
    jest.doMock('@google/adk', () => ({ Gemini: jest.fn(), LlmAgent: jest.fn(), InMemoryRunner }));
    const GoogleAdkProvider = loadProvider();
    const provider = new GoogleAdkProvider();

    await expect(provider.execute({ prompt: 'first' })).resolves.toBe('answer');
    await expect(provider.execute({ prompt: 'second' })).resolves.toBe('answer');
    expect(runners.size).toBe(2);
  });

  it('propagates a model error even after receiving text', async () => {
    class InMemoryRunner {
      async *runEphemeral() {
        yield { author: 'model', content: { parts: [{ text: 'partial' }] } };
        yield { errorCode: 'FAILED', errorMessage: 'model failure' };
      }
    }
    jest.doMock('@google/adk', () => ({ Gemini: jest.fn(), LlmAgent: jest.fn(), InMemoryRunner }));
    const GoogleAdkProvider = loadProvider();
    const provider = new GoogleAdkProvider();

    await expect(provider.execute({ prompt: 'probe' })).rejects.toThrow('model failure');
  });
});
