import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const DATA_FILE = path.join(import.meta.dirname, '..', 'data', 'recipes.json');

async function readAll() {
  try {
    const text = await readFile(DATA_FILE, 'utf8');
    return JSON.parse(text);
  } catch (err) {
    if (err.code === 'ENOENT') {
      await writeAll([]);
      return [];
    }
    throw err;
  }
}

async function writeAll(recipes) {
  await mkdir(path.dirname(DATA_FILE), { recursive: true });
  await writeFile(DATA_FILE, JSON.stringify(recipes, null, 2), 'utf8');
}

export async function getAll() {
  return readAll();
}

export async function getById(id) {
  const recipes = await readAll();
  return recipes.find((recipe) => recipe.id === id) ?? null;
}

export async function create(data) {
  const recipes = await readAll();
  const newRecipe = { ...data, id: randomUUID() };
  recipes.push(newRecipe);
  await writeAll(recipes);
  return newRecipe;
}