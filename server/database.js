import 'dotenv/config';
import { PRODUCTS } from '../src/data/products.js';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
export const hosted = !!url;
let pool,
  sqlite,
  ready,
  queue = Promise.resolve();

async function run(client, sql, values = []) {
  if (hosted) {
    let n = 0;
    return (
      await client.query(
        sql.replace(/\?/g, () => '$' + ++n),
        values,
      )
    ).rows;
  }
  return client.prepare(sql).all(...values);
}

async function atomic(fn) {
  const client = hosted ? await pool.connect() : sqlite;
  try {
    await run(client, hosted ? 'BEGIN' : 'BEGIN IMMEDIATE');
    const result = await fn((...args) => run(client, ...args));
    await run(client, 'COMMIT');
    return result;
  } catch (error) {
    await run(client, 'ROLLBACK').catch(() => {});
    throw error;
  } finally {
    if (hosted) client.release();
  }
}

async function connect() {
  if (hosted) {
    const { Pool } = await import('pg');
    if (!pool) {
      pool = new Pool({ connectionString: url, max: 3, connectionTimeoutMillis: 8000, idleTimeoutMillis: 5000 });
      // Idle connections can close when Neon suspends compute. The pool evicts the client.
      pool.on('error', (error) => console.warn('Idle PostgreSQL connection closed', error.code));
    }
  } else {
    if (process.env.VERCEL) throw new Error('Configure DATABASE_URL for durable storage');
    const { DatabaseSync } = await import('node:sqlite');
    const file = process.env.SQLITE_PATH || resolve('server/data/store.sqlite');
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
    sqlite ??= new DatabaseSync(file);
    sqlite.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL');
  }
  await atomic(async (q) => {
    if (hosted) await q('SELECT pg_advisory_xact_lock(1218291)');
    await q(
      'CREATE TABLE IF NOT EXISTS ac_users(id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT, phone TEXT, role TEXT, hash TEXT, address TEXT, created TEXT)',
    );
    await q(
      'CREATE TABLE IF NOT EXISTS ac_sessions(digest TEXT PRIMARY KEY, owner TEXT REFERENCES ac_users(id), expires BIGINT)',
    );
    await q('CREATE TABLE IF NOT EXISTS ac_catalog(id INTEGER PRIMARY KEY, data TEXT NOT NULL)');
    await q(
      'CREATE TABLE IF NOT EXISTS ac_orders(id TEXT PRIMARY KEY, owner TEXT, created TEXT, data TEXT NOT NULL)',
    );
    await q('CREATE INDEX IF NOT EXISTS ac_owner ON ac_orders(owner,created)');
    await q('CREATE TABLE IF NOT EXISTS ac_news(email TEXT PRIMARY KEY)');
    await q('INSERT INTO ac_catalog VALUES(1,?) ON CONFLICT DO NOTHING', [JSON.stringify(PRODUCTS)]);
  });
}

// Serialize work on the single SQLite connection. Postgres uses row locks for writes.
export async function transaction(fn) {
  ready ??= connect().catch((e) => {
    ready = null;
    throw e;
  });
  await ready;
  if (hosted) return atomic(fn);
  const result = queue.then(() => atomic(fn));
  queue = result.catch(() => {});
  return result;
}

export async function catalog(q, lock = false) {
  const [row] = await q('SELECT data FROM ac_catalog WHERE id=1' + (lock && hosted ? ' FOR UPDATE' : ''));
  return JSON.parse(row.data);
}
export const save = (q, products) => q('UPDATE ac_catalog SET data=? WHERE id=1', [JSON.stringify(products)]);
export const closeDB = () => pool?.end() ?? sqlite?.close();
