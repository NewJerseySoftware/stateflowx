import {
  RuntimeContext,
  RuntimeApp,
} from '../../runtime/index.js';

/** Registers two prompts that share the `counter` key across callers using the same store. */
export class PingPongApp implements RuntimeApp {
  /**
   * `ping` returns `pong`, the current count and a `Date.now()` timestamp.
   * Both handlers treat a missing or null count as zero. Without a store,
   * `increment` returns one but the next `ping` still reports zero.
   *
   * `increment` awaits the write before replying. Its read and write are
   * separate, so overlapping calls can return and store the same count.
   * Store failures reject the affected handler.
   */
  register(runtime: RuntimeContext): void {
    runtime.prompt('ping', async () => {
      const counter =
        await runtime.store?.get<number>(
          'counter'
        ) ?? 0;

      return {
        message: 'pong',
        counter,
        time: Date.now(),
      };
    });

    runtime.prompt('increment', async () => {
      const currentCounter =
        await runtime.store?.get<number>(
          'counter'
        ) ?? 0;

      const nextCounter =
        currentCounter + 1;

      await runtime.store?.set(
        'counter',
        nextCounter
      );

      return {
        counter: nextCounter,
      };
    });
  }
}
