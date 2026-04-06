/**
 * Load .env from api/ directory so env vars are available regardless of process cwd.
 * Must be imported first in server.js (before app or any module that reads process.env).
 */
import { fileURLToPath } from 'url';
import path from 'path';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '..', '.env');
const result = dotenv.config({ path: envPath });

if (result.error && process.env.NODE_ENV !== 'production') {
  console.warn('[env] Could not load .env from', envPath, result.error.message);
}
