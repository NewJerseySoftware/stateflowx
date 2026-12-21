import {
  StoreType,
} from '@stateflowx/common';

/**
 * Asynchronous key-value operations shared by runtime storage backends.
 * Memory retains JavaScript references; MySQL writes JSON. The generic type
 * on a read describes the caller's expectation, not a runtime check.
 */
export interface Store {
  readonly type: StoreType;

  /** Returns `undefined` for a missing key. Use `has` to check presence separately. */
  get<T = unknown>(
    key: string
  ): Promise<T | undefined>;

  /**
   * Appends one element, retaining duplicates. An absent key starts an array;
   * an existing non-array value other than `undefined` becomes its first element.
   * The contract does not guarantee atomic appends across concurrent calls.
   */
  insert<T = unknown>(
    key: string,
    value: T
  ): Promise<void>;

  /** Replaces the entire value, including any array built by `insert`. */
  set<T = unknown>(
    key: string,
    value: T
  ): Promise<void>;

  /** Checks key presence without interpreting the stored value. */
  has(key: string): Promise<boolean>;

  /** Removes the key without reporting whether it existed. */
  delete(key: string): Promise<void>;

  /** Removes all entries in the backing map or table, not just one flow's keys. */
  clear(): Promise<void>;

  /** Releases backend resources when supported; does not clear stored values. */
  close?(): Promise<void>;
}