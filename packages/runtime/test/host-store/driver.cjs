exports.pools = [];
exports.createPool = (options) => {
  const pool = {
    options, statements: [], ends: 0,
    async execute(sql) {
      pool.statements.push(sql);
      await exports.initialize?.();
      return [[]];
    },
    async end() {
      pool.ends++;
      await exports.cleanup?.();
    },
  };
  exports.pools.push(pool);
  return pool;
};
