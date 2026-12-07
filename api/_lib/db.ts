import mysql, { type Pool, type PoolConnection } from 'mysql2/promise';
import { insertOfficialCatalogRows } from './events.js';

export class DatabaseNotConfiguredError extends Error {
  constructor(
    message = 'MySQL database is not configured. Set DATABASE_URL or MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, and MYSQL_DATABASE in environment variables.'
  ) {
    super(message);
    this.name = 'DatabaseNotConfiguredError';
  }
}

export function isDatabaseConfigured(): boolean {
  return Boolean(
    process.env.DATABASE_URL ||
      (process.env.MYSQL_HOST && process.env.MYSQL_USER && process.env.MYSQL_DATABASE)
  );
}

let pool: Pool | null = null;
let lastPoolSignature = '';
let schemaInitialized = false;
let schemaInitPromise: Promise<void> | null = null;

function getEnvConfigSignature(): string {
  return [
    process.env.DATABASE_URL || '',
    process.env.MYSQL_HOST || '',
    process.env.MYSQL_PORT || '3306',
    process.env.MYSQL_USER || '',
    process.env.MYSQL_PASSWORD || '',
    process.env.MYSQL_DATABASE || '',
    process.env.MYSQL_SSL || '',
  ].join('|');
}

function resetPoolIfEnvChanged(): void {
  const sig = getEnvConfigSignature();
  if (lastPoolSignature && sig !== lastPoolSignature) {
    if (pool) {
      pool.end().catch(() => {});
    }
    pool = null;
    schemaInitialized = false;
    schemaInitPromise = null;
  }
  lastPoolSignature = sig;
}

function getBaseConnectionConfig(includeDatabase: boolean) {
  const useSsl = process.env.MYSQL_SSL === 'true' || process.env.MYSQL_SSL === '1';
  const ssl = useSsl ? { rejectUnauthorized: false } : undefined;

  if (process.env.DATABASE_URL) {
    return {
      uri: process.env.DATABASE_URL,
      connectTimeout: 10000,
      ssl,
    };
  }

  return {
    host: process.env.MYSQL_HOST,
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD || '',
    ...(includeDatabase ? { database: process.env.MYSQL_DATABASE } : {}),
    connectTimeout: 10000,
    ssl,
  };
}

function getPoolConfig() {
  const isServerless = process.env.VERCEL === '1';
  return {
    ...getBaseConnectionConfig(true),
    waitForConnections: true,
    connectionLimit: isServerless ? 3 : 10,
    maxIdle: isServerless ? 2 : 5,
    idleTimeout: 30000,
    queueLimit: 20,
    enableKeepAlive: true,
  };
}

export function getPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }

  resetPoolIfEnvChanged();
  if (pool) return pool;

  pool = mysql.createPool(getPoolConfig());
  return pool;
}

interface MigrationStep {
  id: string;
  description: string;
  statements: string[];
}

const MIGRATIONS: MigrationStep[] = [
  {
    id: '001_initial_schema',
    description: 'Create core GENOVATE 2027 symposium tables, foreign keys, unique constraints, and indexes',
    statements: [
      `CREATE TABLE IF NOT EXISTS symposium_settings (
        id INT PRIMARY KEY DEFAULT 1,
        event_date VARCHAR(20) NOT NULL DEFAULT '2027-02-01',
        event_time VARCHAR(20) NULL DEFAULT NULL,
        date_display VARCHAR(120) NOT NULL DEFAULT 'February 1, 2027 — Tentative',
        whatsapp_group_link VARCHAR(512) NULL DEFAULT NULL,
        payment_qr_data_url MEDIUMTEXT NULL,
        payment_account_details TEXT NULL,
        payment_instructions TEXT NULL,
        internal_regno_regex VARCHAR(120) NOT NULL DEFAULT '^[A-Za-z0-9\\\\-\\\\/]{6,20}$',
        sheets_spreadsheet_url VARCHAR(512) NULL DEFAULT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `INSERT IGNORE INTO symposium_settings (id, event_date, event_time, date_display, payment_instructions)
       VALUES (1, '2027-02-01', NULL, 'February 1, 2027 — Tentative', 'Scan the official organizer QR code and submit the exact payable amount along with the transaction reference (UTR) and payment screenshot.')`,

      `CREATE TABLE IF NOT EXISTS users (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        google_sub VARCHAR(128) NOT NULL UNIQUE,
        email VARCHAR(255) NOT NULL UNIQUE,
        name VARCHAR(255) NOT NULL,
        avatar_url VARCHAR(512) NULL,
        role ENUM('participant', 'admin') NOT NULL DEFAULT 'participant',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS registrations (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        registration_ref VARCHAR(32) NOT NULL UNIQUE,
        user_id BIGINT UNSIGNED NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        google_email VARCHAR(255) NOT NULL UNIQUE,
        phone VARCHAR(30) NOT NULL,
        participant_type ENUM('internal', 'external') NOT NULL,
        college_name VARCHAR(255) NOT NULL,
        internal_reg_no VARCHAR(64) NULL,
        rules_accepted TINYINT(1) NOT NULL DEFAULT 1,
        total_amount INT UNSIGNED NOT NULL DEFAULT 0,
        utr_normalized VARCHAR(64) NULL UNIQUE,
        status ENUM('PENDING', 'APPROVED', 'REJECTED', 'FLAGGED') NOT NULL DEFAULT 'PENDING',
        status_reason TEXT NULL,
        reviewed_by VARCHAR(255) NULL,
        reviewed_at DATETIME NULL,
        sheets_synced TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_reg_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
        INDEX idx_reg_status (status),
        INDEX idx_reg_type (participant_type),
        INDEX idx_reg_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS payment_screenshots (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        registration_id BIGINT UNSIGNED NOT NULL UNIQUE,
        mime_type VARCHAR(64) NOT NULL,
        file_size INT UNSIGNED NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        image_data MEDIUMBLOB NOT NULL,
        uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_screenshot_reg FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS registration_events (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        registration_id BIGINT UNSIGNED NOT NULL,
        item_id VARCHAR(64) NOT NULL,
        item_type ENUM('technical', 'non_technical', 'sport') NOT NULL,
        item_title VARCHAR(255) NOT NULL,
        fee_amount INT UNSIGNED NOT NULL,
        team_name VARCHAR(255) NULL,
        CONSTRAINT fk_regevent_reg FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE,
        UNIQUE KEY uq_reg_item (registration_id, item_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS registration_team_members (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        registration_event_id BIGINT UNSIGNED NOT NULL,
        member_name VARCHAR(255) NOT NULL,
        member_email VARCHAR(255) NULL,
        member_phone VARCHAR(30) NULL,
        CONSTRAINT fk_teammember_regevent FOREIGN KEY (registration_event_id) REFERENCES registration_events(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS audit_logs (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        registration_id BIGINT UNSIGNED NOT NULL,
        admin_email VARCHAR(255) NOT NULL,
        action ENUM('APPROVED', 'REJECTED', 'FLAGGED', 'CREATED') NOT NULL,
        reason TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_audit_reg FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS contact_messages (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        subject VARCHAR(255) NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ],
  },
  {
    id: '002_events_catalog',
    description: 'Create persistent editable events table for Technical and Non-Technical events',
    statements: [
      `CREATE TABLE IF NOT EXISTS events (
        id VARCHAR(64) PRIMARY KEY,
        sort_order INT NOT NULL DEFAULT 1,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(120) NOT NULL DEFAULT 'Technical',
        classification ENUM('technical', 'non_technical') NOT NULL DEFAULT 'technical',
        event_date VARCHAR(20) NULL,
        event_timing VARCHAR(120) NULL,
        short_description TEXT NOT NULL,
        full_description MEDIUMTEXT NOT NULL,
        rules_json MEDIUMTEXT NOT NULL,
        instructions_json MEDIUMTEXT NOT NULL,
        fee_amount INT UNSIGNED NOT NULL DEFAULT 100,
        is_team TINYINT(1) NOT NULL DEFAULT 0,
        min_team_members INT UNSIGNED NOT NULL DEFAULT 1,
        max_team_members INT UNSIGNED NOT NULL DEFAULT 1,
        team_size VARCHAR(120) NULL,
        venue VARCHAR(255) NULL,
        duration VARCHAR(120) NULL,
        coordinator_name VARCHAR(255) NULL,
        coordinator_phone VARCHAR(30) NULL,
        is_enabled TINYINT(1) NOT NULL DEFAULT 1,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_events_enabled_sort (is_enabled, sort_order)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ],
  },
];

async function ensureEventsScheduleColumns(db: Pool): Promise<void> {
  const [cols]: any = await db.query(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'events'
       AND COLUMN_NAME IN ('event_date', 'event_timing')`
  );
  const existing = new Set((cols || []).map((c: any) => String(c.COLUMN_NAME)));
  if (!existing.has('event_date')) {
    await db.execute('ALTER TABLE events ADD COLUMN event_date VARCHAR(20) NULL AFTER classification');
  }
  if (!existing.has('event_timing')) {
    await db.execute('ALTER TABLE events ADD COLUMN event_timing VARCHAR(120) NULL AFTER event_date');
  }
}

async function ensureDatabaseExistsIfConfigured(): Promise<void> {
  if (process.env.DATABASE_URL) return;
  const dbName = (process.env.MYSQL_DATABASE || '').trim();
  if (!/^[A-Za-z0-9_]{1,64}$/.test(dbName)) {
    throw new Error('Invalid MYSQL_DATABASE identifier. Use alphanumeric characters and underscores only.');
  }

  let bootstrapConn;
  try {
    bootstrapConn = await mysql.createConnection(getBaseConnectionConfig(false));
    await bootstrapConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } catch (err: any) {
    // Allow managed MySQL accounts without global CREATE DATABASE privilege if the target DB already exists
    if (err?.code !== 'ER_DBACCESS_DENIED_ERROR') {
      throw err;
    }
  } finally {
    if (bootstrapConn) {
      await bootstrapConn.end().catch(() => {});
    }
  }
}

async function runMigrations(db: Pool): Promise<void> {
  await db.execute(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      id VARCHAR(64) PRIMARY KEY,
      description VARCHAR(255) NOT NULL,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  const [appliedRows]: any = await db.query('SELECT id FROM schema_migrations');
  const appliedIds = new Set<string>((appliedRows || []).map((r: any) => String(r.id)));

  for (const migration of MIGRATIONS) {
    if (appliedIds.has(migration.id)) continue;
    for (const stmt of migration.statements) {
      await db.execute(stmt);
    }
    await db.execute(
      `INSERT IGNORE INTO schema_migrations (id, description) VALUES (?, ?)`,
      [migration.id, migration.description]
    );
  }

  await ensureEventsScheduleColumns(db);

  if (!appliedIds.has('003_official_events_schedule')) {
    await db.execute('DELETE FROM events');
    await insertOfficialCatalogRows(db);
    await db.execute(
      `UPDATE symposium_settings
       SET event_date = '2027-02-01',
           event_time = COALESCE(event_time, '08:00'),
           date_display = CASE
             WHEN date_display = 'February 1, 2027 — Tentative' THEN '01 – 02 February 2027'
             ELSE date_display
           END
       WHERE id = 1`
    );
    await db.execute(
      `INSERT IGNORE INTO schema_migrations (id, description) VALUES (?, ?)`,
      [
        '003_official_events_schedule',
        'Replace placeholder catalog with official 18 Technical & Non-Technical events and schedule dates/timings',
      ]
    );
  }
}

export async function getInitializedPool(): Promise<Pool> {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }

  resetPoolIfEnvChanged();

  if (!schemaInitialized) {
    if (!schemaInitPromise) {
      schemaInitPromise = (async () => {
        await ensureDatabaseExistsIfConfigured();
        const db = getPool();
        await runMigrations(db);
        schemaInitialized = true;
      })().finally(() => {
        schemaInitPromise = null;
      });
    }
    await schemaInitPromise;
  }

  return getPool();
}

export async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const db = await getInitializedPool();
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
