import pg from 'pg';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { Pool } = pg;
const here = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.join(here, 'data', 'project.json');
const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000
    })
  : null;

export async function initializeStore(seedProject) {
  if (pool) {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await pool.query(
      'INSERT INTO projects (id, data) VALUES ($1, $2::jsonb) ON CONFLICT (id) DO NOTHING',
      ['main', JSON.stringify(seedProject)]
    );
    return;
  }
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  try { await fs.access(dataFile); }
  catch { await fs.writeFile(dataFile, JSON.stringify(seedProject, null, 2)); }
}

export async function readProject() {
  if (pool) {
    const result = await pool.query('SELECT data FROM projects WHERE id = $1', ['main']);
    return result.rows[0]?.data ?? null;
  }
  return JSON.parse(await fs.readFile(dataFile, 'utf8'));
}

export async function writeProject(project) {
  if (pool) {
    await pool.query(
      `INSERT INTO projects (id, data, updated_at) VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      ['main', JSON.stringify(project)]
    );
    return;
  }
  const temp = dataFile + '.tmp';
  await fs.writeFile(temp, JSON.stringify(project, null, 2));
  await fs.rename(temp, dataFile);
}

export async function closeStore() { if (pool) await pool.end(); }