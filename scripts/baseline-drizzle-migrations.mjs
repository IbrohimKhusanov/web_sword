#!/usr/bin/env node
/**
 * Records existing baseline Drizzle SQL migration(s) in drizzle.__drizzle_migrations
 * for databases whose tables were already created prior to tracking SQL migration files.
 * This prevents drizzle-kit migrate from re-running CREATE TABLE 0000_*.sql while enabling
 * clean versioned migrations (0001_*.sql, etc.) for all future schema changes.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

function createPool() {
  const dbUrl = (process.env.TARGET_DATABASE_URL || process.env.DATABASE_URL)?.trim();
  if (dbUrl) {
    return new Pool({ connectionString: dbUrl, max: 1 });
  }
  return new Pool({
    host: process.env.SQL_HOST,
    port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : 5432,
    user: process.env.SQL_ADMIN_USER || process.env.SQL_USER,
    password: process.env.SQL_ADMIN_PASSWORD || process.env.SQL_PASSWORD,
    database: process.env.SQL_DB_NAME,
    ssl: process.env.SQL_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    max: 1,
  });
}

async function main() {
  const journalPath = path.resolve(process.cwd(), 'drizzle/meta/_journal.json');
  if (!fs.existsSync(journalPath)) {
    throw new Error('drizzle/meta/_journal.json not found. Run npm run db:generate first.');
  }

  const journal = JSON.parse(fs.readFileSync(journalPath, 'utf8'));
  const firstEntry = journal.entries?.[0];
  if (!firstEntry) {
    throw new Error('No migration entries found in drizzle/meta/_journal.json.');
  }

  const sqlPath = path.resolve(process.cwd(), `drizzle/${firstEntry.tag}.sql`);
  const sqlContent = fs.readFileSync(sqlPath, 'utf8');
  const hash = crypto.createHash('sha256').update(sqlContent).digest('hex');

  const pool = createPool();
  const client = await pool.connect();
  try {
    const tblCheck = await client.query(
      `SELECT to_regclass('public.store_settings') AS exists`
    );
    if (!tblCheck.rows[0]?.exists) {
      throw new Error('Tables do not exist yet; run npm run db:migrate directly instead of baselining.');
    }

    await client.query(`CREATE SCHEMA IF NOT EXISTS "drizzle"`);
    await client.query(`
      CREATE TABLE IF NOT EXISTS "drizzle"."__drizzle_migrations" (
        id SERIAL PRIMARY KEY,
        hash text NOT NULL,
        created_at bigint
      )
    `);

    const existing = await client.query(
      `SELECT id FROM "drizzle"."__drizzle_migrations" WHERE hash = $1 LIMIT 1`,
      [hash]
    );
    if (existing.rows.length === 0) {
      await client.query(
        `INSERT INTO "drizzle"."__drizzle_migrations" (hash, created_at) VALUES ($1, $2)`,
        [hash, firstEntry.when]
      );
      console.log(`Baselined migration ${firstEntry.tag} (hash=${hash.slice(0, 12)}...)`);
    } else {
      console.log(`Migration ${firstEntry.tag} is already recorded.`);
    }
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Baseline failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
