import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

function loadEnv() {
  const root = process.cwd();
  for (const file of ['.env', '.env.local']) {
    const fullPath = path.join(root, file);
    if (!fs.existsSync(fullPath)) continue;
    const raw = fs.readFileSync(fullPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).replace(/^export\s+/, '').trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnv();

  const useSsl = process.env.MYSQL_SSL === 'true' || process.env.MYSQL_SSL === '1';
  const ssl = useSsl ? { rejectUnauthorized: false } : undefined;
  const dbName = (process.env.MYSQL_DATABASE || 'genovate_2027').trim();

  if (!process.env.DATABASE_URL && (!process.env.MYSQL_HOST || !process.env.MYSQL_USER)) {
    console.error('Database config incomplete: set DATABASE_URL or MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE in .env.local.');
    process.exit(1);
  }

  let conn;
  try {
    if (process.env.DATABASE_URL) {
      conn = await mysql.createConnection({ uri: process.env.DATABASE_URL, multipleStatements: true, ssl });
    } else {
      conn = await mysql.createConnection({
        host: process.env.MYSQL_HOST,
        port: Number(process.env.MYSQL_PORT || 3306),
        user: process.env.MYSQL_USER,
        password: process.env.MYSQL_PASSWORD || '',
        multipleStatements: true,
        ssl,
      });
      await conn.query(
        `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      await conn.changeUser({ database: dbName });
    }

    const migrationsDir = path.join(process.cwd(), 'database', 'migrations');
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    await conn.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
        id VARCHAR(64) PRIMARY KEY,
        description VARCHAR(255) NOT NULL,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    );

    const [appliedRows] = await conn.query('SELECT id FROM schema_migrations');
    const applied = new Set(appliedRows.map((r) => String(r.id)));

    for (const file of files) {
      const id = file.replace(/\.sql$/, '');
      if (applied.has(id)) {
        console.log(`Migration already applied: ${id}`);
        continue;
      }
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await conn.query(sql);
      await conn.execute(
        `INSERT IGNORE INTO schema_migrations (id, description) VALUES (?, ?)`,
        [id, `SQL migration ${file}`]
      );
      console.log(`Applied migration: ${id}`);
    }

    const [tables] = await conn.query('SHOW TABLES');
    const tableNames = tables.map((row) => Object.values(row)[0]);
    console.log('Verified tables:', tableNames.join(', '));
  } catch (err) {
    console.error('Migration failed:', err?.code || 'ERR', err?.message || err);
    process.exit(1);
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

main();
