import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import path from 'node:path';

const DATA_DIR = path.join(import.meta.dirname, '..', '..', 'data');
const FILE = path.join(DATA_DIR, 'recipes.json');

export async function readAll() {
  try {
    return JSON.parse(await readFile(FILE, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') {
      await writeAll([]);
      return [];
    }
    throw err;
  }
}

export async function writeAll(items) {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  await writeFile(tmp, JSON.stringify(items, null, 2), 'utf8');
  await rename(tmp, FILE);
}
