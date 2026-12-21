import {
  StoreAction,
} from '@stateflowx/common';

import {
  RuntimeContext,
} from '../../../runtime/runtime-context.interface.js';

/** Executes flow actions against the store available on the runtime context at each call. */
export class StoreActionExecutor {
  constructor(
    private readonly runtime: RuntimeContext
  ) { }

  /**
   * Checks storage availability and any requested backend before dispatch.
   * Validation errors and backend failures reject the returned promise.
   *
   * @param results - Prior action results by ID. Set requires exactly one
   * input connector and a matching map entry. A present `undefined` value
   * is passed to the backend, which may reject it.
   * @returns Get forwards the read result. Set returns the input after the
   * write completes. Delete reports `{ deleted: true, key }` even for a
   * missing key. Clear reports `{ cleared: true }` after clearing the store.
   * Insert falls through without a write and resolves to `undefined`.
   */
  async execute(
    action: StoreAction,
    results: Map<string, unknown>
  ): Promise<unknown> {
    const store = this.runtime.store;

    if (!store) {
      throw new Error(
        `Store action "${action.id}" cannot execute because storage is disabled`
      );
    }

    if (
      action.store &&
      store.type !== action.store
    ) {
      throw new Error(
        `Store action "${action.id}" requires "${action.store}", but the active store is "${store.type}"`
      );
    }

    switch (action.operation) {
      case 'get': {
        const key =
          this.requireKey(action);

        return store.get(key);
      }

      case 'set': {
        const key =
          this.requireKey(action);

        const connectors =
          action.inputConnectors ?? [];

        if (connectors.length !== 1) {
          throw new Error(
            `Store set action "${action.id}" requires exactly one input connector`
          );
        }

        const sourceActionId =
          connectors[0].actionId;

        if (!results.has(sourceActionId)) {
          throw new Error(
            `Input not available: ${sourceActionId}`
          );
        }

        const value =
          results.get(sourceActionId);

        await store.set(
          key,
          value
        );

        return value;
      }

      case 'delete': {
        const key =
          this.requireKey(action);

        await store.delete(key);

        return {
          deleted: true,
          key,
        };
      }

      case 'clear': {
        await store.clear();

        return {
          cleared: true,
        };
      }




      
    }
  }

  /** Throws synchronously for a missing or empty key. Whitespace is preserved. */
  private requireKey(
    action: StoreAction
  ): string {
    if (!action.key) {
      throw new Error(
        `Store action "${action.id}" requires a key`
      );
    }

    return action.key;
  }

  
}