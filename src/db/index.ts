import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const databaseUrl = process.env.DATABASE_URL?.trim();
    const useConnectionString = Boolean(databaseUrl);
    const maxConnections = process.env.VERCEL ? 3 : 10;
    const sslOption =
      process.env.SQL_SSL === 'true' ? { rejectUnauthorized: false } : undefined;

    global._postgresPool = new Pool(
      useConnectionString
        ? {
            connectionString: databaseUrl,
            max: maxConnections,
            idleTimeoutMillis: 10000,
            connectionTimeoutMillis: 15000,
            ...(sslOption ? { ssl: sslOption } : {}),
          }
        : {
            host: process.env.SQL_HOST,
            port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : 5432,
            user: process.env.SQL_USER,
            password: process.env.SQL_PASSWORD,
            database: process.env.SQL_DB_NAME,
            max: maxConnections,
            idleTimeoutMillis: 10000,
            connectionTimeoutMillis: 15000,
            ...(sslOption ? { ssl: sslOption } : {}),
          }
    );

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

export const pool = createPool();
export const db = drizzle(pool, { schema });
