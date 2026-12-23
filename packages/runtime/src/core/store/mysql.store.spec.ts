import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const createPool = jest.fn();
jest.doMock('mysql2/promise', () => ({ createPool }));
const { MySqlStore } = jest.requireActual<typeof import('./mysql.store.js')>('./mysql.store.js');
const { StoreFactory } = jest.requireActual<typeof import('./store.factory.js')>('./store.factory.js');

const config = {
  type: 'mysql' as const, host: 'localhost', database: 'test', user: 'test', password: '',
};

function mockPool() {
  const pool = {
    execute: jest.fn<(sql: string) => Promise<void>>().mockResolvedValue(undefined),
    end: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
  };
  createPool.mockReturnValueOnce(pool);
  return pool;
}

describe('MySqlStore', () => {
  beforeEach(() => { createPool.mockReset(); });

  it('validates first and creates independent pools synchronously without querying', async () => {
    expect(() => new MySqlStore({ ...config, table: '' })).toThrow('Invalid MySQL store table name');
    expect(createPool).not.toHaveBeenCalled();
    const first = mockPool();
    const second = mockPool();
    const direct = new MySqlStore(config);
    const custom = new MySqlStore({ ...config, port: 3307, connectionLimit: 2 });
    const defaults = {
      host: 'localhost', database: 'test', user: 'test', password: '',
      port: 3306, connectionLimit: 10, waitForConnections: true, queueLimit: 0,
    };
    expect(createPool).toHaveBeenNthCalledWith(1, defaults);
    expect(createPool).toHaveBeenNthCalledWith(2, { ...defaults, port: 3307, connectionLimit: 2 });
    expect(first.execute).not.toHaveBeenCalled();
    expect(second.execute).not.toHaveBeenCalled();
    await direct.initialize();
    expect(first.execute).toHaveBeenCalledWith(expect.stringContaining('CREATE TABLE IF NOT EXISTS `stateflow_store`'));
    await direct.close();
    expect(first.end).toHaveBeenCalledTimes(1);
    expect(second.end).not.toHaveBeenCalled();
    await custom.close();
    expect(second.end).toHaveBeenCalledTimes(1);
  });

  it('waits for custom table initialization before resolving the factory', async () => {
    const pool = mockPool();
    let finishSchema!: () => void;
    const schema = new Promise<void>(resolve => { finishSchema = resolve; });
    pool.execute.mockReturnValueOnce(schema);
    const resolved = jest.fn();
    const pending = StoreFactory.create({ ...config, table: 'custom_store' }).then(store => {
      resolved();
      return store;
    });
    await new Promise(resolve => setImmediate(resolve));
    expect(pool.execute).toHaveBeenCalledWith(expect.stringContaining('CREATE TABLE IF NOT EXISTS `custom_store`'));
    expect(resolved).not.toHaveBeenCalled();
    finishSchema();
    const store = await pending;
    expect(store).toBeInstanceOf(MySqlStore);
    await store?.close?.();
    expect(pool.end).toHaveBeenCalledTimes(1);
  });

  it('propagates initialization failure without selecting memory', async () => {
    const failure = new Error('schema failed');
    mockPool().execute.mockRejectedValueOnce(failure);
    await expect(StoreFactory.create(config)).rejects.toBe(failure);
  });
});
