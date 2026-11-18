#!/usr/bin/env node
/**
 * Consistent read-only backup of Cloud SQL (PostgreSQL) before data migration.
 * Reads connection settings from env (SQL_HOST, SQL_PORT, SQL_USER, SQL_PASSWORD, SQL_DB_NAME)
 * or SOURCE_DATABASE_URL. Never writes credentials into the backup files.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

const TABLES_IN_ORDER = [
  'store_settings',
  'users',
  'work_schedules',
  'schedule_exceptions',
  'categories',
  'category_translations',
  'products',
  'product_translations',
  'product_images',
  'services',
  'service_translations',
  'orders',
  'order_items',
  'bookings',
  'booking_slot_locks',
  'telegram_notifications',
];

function createSourcePool() {
  const sourceUrl = process.env.SOURCE_DATABASE_URL?.trim();
  if (sourceUrl) {
    return new Pool({ connectionString: sourceUrl, max: 1 });
  }
  return new Pool({
    host: process.env.SQL_HOST,
    port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : 5432,
    user: process.env.SQL_USER,
    password: process.env.SQL_PASSWORD,
    database: process.env.SQL_DB_NAME,
    ssl: process.env.SQL_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    max: 1,
  });
}

function sqlLiteral(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
  if (val instanceof Date) return `'${val.toISOString()}'::timestamptz`;
  if (typeof val === 'object') {
    const escaped = JSON.stringify(val).replace(/'/g, "''");
    return `'${escaped}'::jsonb`;
  }
  const escaped = String(val).replace(/'/g, "''");
  return `'${escaped}'`;
}

async function main() {
  const pool = createSourcePool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');

    const tablesData = {};
    const rowCounts = {};
    const sequences = {};
    const sqlStatements = [
      '-- SWORD Cloud SQL logical backup (read-only repeatable-read snapshot)',
      `-- Created at: ${new Date().toISOString()}`,
      'BEGIN;',
      '',
    ];

    for (const table of TABLES_IN_ORDER) {
      const colRes = await client.query(
        `SELECT column_name, data_type FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = $1
         ORDER BY ordinal_position`,
        [table]
      );
      const cols = colRes.rows.map((r) => r.column_name);
      const orderBy = cols.includes('id') ? 'ORDER BY id ASC' : '';
      const res = await client.query(`SELECT * FROM "${table}" ${orderBy}`);

      tablesData[table] = res.rows;
      rowCounts[table] = res.rows.length;

      if (cols.includes('id')) {
        const seqRes = await client.query(
          `SELECT pg_get_serial_sequence($1, 'id') AS seq_name`,
          [table]
        );
        const seqName = seqRes.rows[0]?.seq_name;
        if (seqName) {
          const valRes = await client.query(`SELECT last_value, is_called FROM ${seqName}`);
          sequences[table] = {
            seqName,
            lastValue: Number(valRes.rows[0].last_value),
            isCalled: Boolean(valRes.rows[0].is_called),
          };
        }
      }

      sqlStatements.push(`-- Table: ${table} (${res.rows.length} rows)`);
      for (const row of res.rows) {
        const colList = cols.map((c) => `"${c}"`).join(', ');
        const valList = cols.map((c) => sqlLiteral(row[c])).join(', ');
        sqlStatements.push(
          `INSERT INTO "${table}" (${colList}) VALUES (${valList}) ON CONFLICT DO NOTHING;`
        );
      }
      sqlStatements.push('');
    }

    for (const [table, seq] of Object.entries(sequences)) {
      sqlStatements.push(
        `SELECT setval('${seq.seqName}', GREATEST((SELECT COALESCE(MAX(id), 1) FROM "${table}"), 1), (SELECT COUNT(*) > 0 FROM "${table}"));`
      );
    }

    sqlStatements.push('COMMIT;', '');

    await client.query('COMMIT');

    const backupDir = path.resolve(process.cwd(), '.backups');
    fs.mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const jsonPath = path.join(backupDir, `cloudsql-backup-${stamp}.json`);
    const sqlPath = path.join(backupDir, `cloudsql-backup-${stamp}.sql`);

    const jsonPayload = JSON.stringify(
      {
        createdAt: new Date().toISOString(),
        sourceHost: process.env.SQL_HOST ? 'configured-sql-host' : 'source-database-url',
        rowCounts,
        sequences,
        tables: tablesData,
      },
      null,
      2
    );
    const sqlPayload = sqlStatements.join('\n');

    fs.writeFileSync(jsonPath, jsonPayload, 'utf8');
    fs.writeFileSync(sqlPath, sqlPayload, 'utf8');

    const jsonSha256 = crypto.createHash('sha256').update(jsonPayload).digest('hex');
    const sqlSha256 = crypto.createHash('sha256').update(sqlPayload).digest('hex');

    console.log(
      JSON.stringify(
        {
          ok: true,
          jsonPath: path.relative(process.cwd(), jsonPath),
          sqlPath: path.relative(process.cwd(), sqlPath),
          jsonSha256,
          sqlSha256,
          rowCounts,
        },
        null,
        2
      )
    );
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Backup failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
