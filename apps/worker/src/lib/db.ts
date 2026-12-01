import pg from 'pg';

pg.types.setTypeParser(20, (v) => Number.parseInt(v, 10));

export type Db = pg.Pool;

export function createPool(connectionString: string, max = 5): Db {
  return new pg.Pool({ connectionString, max });
}
