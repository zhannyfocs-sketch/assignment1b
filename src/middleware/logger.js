import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const LOG_DIR = path.join(import.meta.dirname, '..', '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'requests.log');

export function requestLogger(req, res, next) {
  const start = Date.now();

  res.on('finish', async () => {
    const duration = Date.now() - start;
    const line = `[${new Date(start).toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`;
    console.log(line);
    try {
      await mkdir(LOG_DIR, { recursive: true });
      await appendFile(LOG_FILE, line + '\n', 'utf8');
    } catch (err) {
      console.error('Could not write to log file:', err.message);
    }
  });

  next();
}
