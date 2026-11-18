#!/usr/bin/env node
/**
 * Safe idempotent migration from Cloud SQL (SQL_*) -> Target PostgreSQL (DATABASE_URL / TARGET_DATABASE_URL).
 *
 * Flags:
 *   --dry-run        Inspect counts and differences without writing to target
 *   --verify-only    Verify counts, foreign-key integrity, and sequence alignment on target
 *   --exclude-orders Copy store_settings, schedules, catalog, and services WITHOUT orders/bookings/notifications
 *                    (useful for clean Preview environments without test/production order history)
 *
 * Security:
 * - Reads credentials strictly from environment variables (never hardcoded or logged).
 * - Source is read inside a READ ONLY REPEATABLE READ transaction.
 * - Target writes run inside a single atomic BEGIN...COMMIT transaction without deleting rows.
 */
import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

const ALL_TABLES = [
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

const ORDER_AND_BOOKING_TABLES = new Set([
  'orders',
  'order_items',
  'bookings',
  'booking_slot_locks',
  'telegram_notifications',
]);

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const verifyOnly = args.has('--verify-only');
const excludeOrders = args.has('--exclude-orders');

function createSourcePool() {
  const sourceUrl = process.env.SOURCE_DATABASE_URL?.trim();
  if (sourceUrl) {
    return new Pool({ connectionString: sourceUrl, max: 1 });
  }
  if (!process.env.SQL_HOST || !process.env.SQL_USER || !process.env.SQL_PASSWORD || !process.env.SQL_DB_NAME) {
    throw new Error('Missing source Cloud SQL variables (SQL_HOST/SQL_USER/SQL_PASSWORD/SQL_DB_NAME).');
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

function createTargetPool() {
  const targetUrl = (process.env.TARGET_DATABASE_URL || process.env.DATABASE_URL)?.trim();
  if (!targetUrl) {
    throw new Error('Missing TARGET_DATABASE_URL or DATABASE_URL for target Neon database.');
  }
  return new Pool({ connectionString: targetUrl, max: 1 });
}

async function getTableColumns(client, table) {
  const res = await client.query(
    `SELECT column_name, data_type FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1
     ORDER BY ordinal_position`,
    [table]
  );
  return res.rows;
}

async function getCounts(client) {
  const counts = {};
  for (const t of ALL_TABLES) {
    const r = await client.query(`SELECT count(*)::int AS c FROM "${t}"`);
    counts[t] = r.rows[0].c;
  }
  return counts;
}

async function verifyTargetIntegrity(client) {
  const orphanChecks = [
    [
      'category_translations -> categories',
      `SELECT count(*)::int AS c FROM category_translations ct LEFT JOIN categories c ON c.id = ct.category_id WHERE c.id IS NULL`,
    ],
    [
      'products -> categories',
      `SELECT count(*)::int AS c FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE c.id IS NULL`,
    ],
    [
      'product_translations -> products',
      `SELECT count(*)::int AS c FROM product_translations pt LEFT JOIN products p ON p.id = pt.product_id WHERE p.id IS NULL`,
    ],
    [
      'product_images -> products',
      `SELECT count(*)::int AS c FROM product_images pi LEFT JOIN products p ON p.id = pi.product_id WHERE p.id IS NULL`,
    ],
    [
      'service_translations -> services',
      `SELECT count(*)::int AS c FROM service_translations st LEFT JOIN services s ON s.id = st.service_id WHERE s.id IS NULL`,
    ],
    [
      'order_items -> orders',
      `SELECT count(*)::int AS c FROM order_items oi LEFT JOIN orders o ON o.id = oi.order_id WHERE o.id IS NULL`,
    ],
    [
      'bookings -> services',
      `SELECT count(*)::int AS c FROM bookings b LEFT JOIN services s ON s.id = b.service_id WHERE s.id IS NULL`,
    ],
    [
      'booking_slot_locks -> bookings',
      `SELECT count(*)::int AS c FROM booking_slot_locks l LEFT JOIN bookings b ON b.id = l.booking_id WHERE b.id IS NULL`,
    ],
  ];

  const orphans = {};
  for (const [name, sql] of orphanChecks) {
    const r = await client.query(sql);
    orphans[name] = r.rows[0].c;
  }

  const sequences = {};
  for (const t of ALL_TABLES) {
    const seqRes = await client.query(`SELECT pg_get_serial_sequence($1, 'id') AS seq_name`, [t]);
    const seqName = seqRes.rows[0]?.seq_name;
    if (!seqName) continue;
    const maxRes = await client.query(`SELECT COALESCE(MAX(id), 0)::int AS max_id FROM "${t}"`);
    const valRes = await client.query(`SELECT last_value::int AS last_val, is_called FROM ${seqName}`);
    const maxId = maxRes.rows[0].max_id;
    const lastVal = valRes.rows[0].last_val;
    sequences[t] = {
      seqName,
      maxId,
      lastVal,
      isCalled: valRes.rows[0].is_called,
      ok: lastVal >= Math.max(maxId, 1),
    };
  }

  return { orphans, sequences };
}

async function main() {
  const sourcePool = createSourcePool();
  const targetPool = createTargetPool();
  const srcClient = await sourcePool.connect();
  const dstClient = await targetPool.connect();

  try {
    await srcClient.query('BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const sourceCounts = await getCounts(srcClient);

    if (verifyOnly) {
      const targetCounts = await getCounts(dstClient);
      const integrity = await verifyTargetIntegrity(dstClient);
      await srcClient.query('COMMIT');
      console.log(JSON.stringify({ mode: 'verify-only', sourceCounts, targetCounts, integrity }, null, 2));
      return;
    }

    const tablesToMigrate = excludeOrders
      ? ALL_TABLES.filter((t) => !ORDER_AND_BOOKING_TABLES.has(t))
      : ALL_TABLES;

    const snapshot = {};
    for (const t of tablesToMigrate) {
      const cols = await getTableColumns(srcClient, t);
      const orderClause = cols.some((c) => c.column_name === 'id') ? 'ORDER BY id ASC' : '';
      const res = await srcClient.query(`SELECT * FROM "${t}" ${orderClause}`);
      snapshot[t] = { cols, rows: res.rows };
    }
    await srcClient.query('COMMIT');

    if (dryRun) {
      const targetCounts = await getCounts(dstClient);
      console.log(
        JSON.stringify(
          {
            mode: 'dry-run',
            excludeOrders,
            sourceCounts,
            targetCounts,
            tablesPlanned: tablesToMigrate,
          },
          null,
          2
        )
      );
      return;
    }

    await dstClient.query('BEGIN');
    for (const t of tablesToMigrate) {
      const { cols, rows } = snapshot[t];
      if (rows.length === 0) continue;

      const colNames = cols.map((c) => c.column_name);
      const colList = colNames.map((c) => `"${c}"`).join(', ');
      const nonIdCols = colNames.filter((c) => c !== 'id');
      const updateClause =
        nonIdCols.length > 0
          ? `DO UPDATE SET ${nonIdCols.map((c) => `"${c}" = EXCLUDED."${c}"`).join(', ')}`
          : 'DO NOTHING';

      for (const row of rows) {
        const placeholders = colNames.map((_, idx) => `$${idx + 1}`).join(', ');
        const values = cols.map((c) => {
          const val = row[c.column_name];
          if (c.data_type === 'jsonb' && val !== null && val !== undefined) {
            return JSON.stringify(val);
          }
          return val;
        });

        await dstClient.query(
          `INSERT INTO "${t}" (${colList}) VALUES (${placeholders}) ON CONFLICT ("id") ${updateClause}`,
          values
        );
      }
    }

    // Synchronize all PostgreSQL SERIAL sequences after id-preserving upserts
    for (const t of ALL_TABLES) {
      const seqRes = await dstClient.query(`SELECT pg_get_serial_sequence($1, 'id') AS seq_name`, [t]);
      const seqName = seqRes.rows[0]?.seq_name;
      if (seqName) {
        await dstClient.query(
          `SELECT setval($1, GREATEST((SELECT COALESCE(MAX(id), 1) FROM "${t}"), 1), (SELECT COUNT(*) > 0 FROM "${t}"))`,
          [seqName]
        );
      }
    }

    await dstClient.query('COMMIT');

    const targetCounts = await getCounts(dstClient);
    const integrity = await verifyTargetIntegrity(dstClient);

    console.log(
      JSON.stringify(
        {
          mode: 'migrated',
          excludeOrders,
          sourceCounts,
          targetCounts,
          integrity,
        },
        null,
        2
      )
    );
  } catch (err) {
    await dstClient.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    srcClient.release();
    dstClient.release();
    await sourcePool.end();
    await targetPool.end();
  }
}

main().catch((err) => {
  console.error('Migration failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
