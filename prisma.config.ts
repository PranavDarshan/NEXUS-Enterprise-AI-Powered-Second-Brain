// @ts-nocheck
import path from 'node:path';
import { defineConfig } from 'prisma/config';

const dbPath = path.join(__dirname, 'prisma', 'nexus.db');

export default defineConfig({
  earlyAccess: true,
  schema: path.join(__dirname, 'prisma', 'schema.prisma'),
  datasource: {
    url: `file:${dbPath}`,
  },
  migrations: {
    seed: 'npx ts-node prisma/seed.ts',
  },
  migrate: {
    async adapter() {
      const { PrismaBetterSQLite3 } = await import('@prisma/adapter-better-sqlite3');
      const Database = (await import('better-sqlite3')).default;
      const db = new Database(dbPath);
      return new PrismaBetterSQLite3(db);
    },
  },
});
