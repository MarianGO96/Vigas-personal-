import "server-only";
import mysql from "mysql2/promise";

/**
 * MySQL database provided by the hosting (GoDaddy app → Settings → Hosted Database).
 * Connection comes from DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD (set them under "Secrets").
 */
export function dbConfigured() {
  return !!(process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER);
}

let pool: mysql.Pool | null = null;

function getPool() {
  if (!dbConfigured()) throw new Error("Database is not configured (DB_HOST / DB_NAME / DB_USER)");
  pool ??= mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectionLimit: 5,
    connectTimeout: 5000,
    charset: "utf8mb4",
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : undefined,
  });
  return pool;
}

/** Same statements as db/schema.sql. Created automatically on first use, so no manual import is needed. */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS site_content (
     id VARCHAR(32) NOT NULL PRIMARY KEY,
     data LONGTEXT NOT NULL,
     updated_at DATETIME(3) NOT NULL,
     updated_by VARCHAR(255) NULL
   ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS admin_users (
     id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
     email VARCHAR(255) NOT NULL UNIQUE,
     password_hash VARCHAR(255) NOT NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
   ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS site_images (
     id VARCHAR(40) NOT NULL PRIMARY KEY,
     mime VARCHAR(40) NOT NULL,
     data MEDIUMBLOB NOT NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
   )`,
];

let schemaReady: Promise<void> | null = null;

function ensureSchema() {
  schemaReady ??= (async () => {
    const p = getPool();
    for (const sql of SCHEMA) await p.query(sql);
  })().catch((err) => {
    schemaReady = null;
    throw err;
  });
  return schemaReady;
}

export async function query<T = unknown>(sql: string, params: unknown[] = []): Promise<T> {
  await ensureSchema();
  const [rows] = await getPool().query(sql, params);
  return rows as T;
}
