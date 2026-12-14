import { open } from '@op-engineering/op-sqlite';
import type { SqlDriver } from './driver';
import { WealthRepository } from './repository';

export function createOpSqliteDriver(dbName = 'future_wealth.db'): SqlDriver {
  const db = open({ name: dbName });
  return {
    async exec(sql: string) {
      const statements = sql
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);
      for (const stmt of statements) {
        await db.execute(stmt);
      }
    },
    async run(sql: string, params: unknown[] = []) {
      await db.execute(sql, params);
    },
    async get<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const res = await db.execute(sql, params);
      return (res.rows?.[0] as T | undefined) ?? undefined;
    },
    async all<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const res = await db.execute(sql, params);
      return (res.rows as T[]) ?? [];
    },
    async transaction(fn: () => Promise<void>) {
      await db.transaction(async () => {
        await fn();
      });
    },
  };
}

let repoInstance: WealthRepository | null = null;
let initPromise: Promise<WealthRepository> | null = null;

export async function getWealthRepository(): Promise<WealthRepository> {
  if (repoInstance) return repoInstance;
  if (!initPromise) {
    initPromise = (async () => {
      const driver = createOpSqliteDriver();
      const repo = new WealthRepository(driver);
      await repo.initAndSeed();
      repoInstance = repo;
      return repo;
    })();
  }
  return initPromise;
}
