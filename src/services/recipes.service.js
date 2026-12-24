import { randomUUID } from 'node:crypto';
import * as repo from '../repositories/recipes.repository.js';
import { HttpError } from '../utils/HttpError.js';
import { SORT_FIELDS } from '../utils/constants.js';

const notFound = (id) => new HttpError(404, `Recipe with ID ${id} does not exist`);

function queryString(name, value) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new HttpError(400, `Query parameter "${name}" must appear only once`);
  return value;
}

function queryInt(name, value, fallback, min, max) {
  const text = queryString(name, value);
  if (text === undefined) return fallback;
  const n = Number(text);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new HttpError(400, `Query parameter "${name}" must be a whole number from ${min} to ${max}`);
  }
  return n;
}

const compare = (a, b) => (typeof a === 'number' ? a - b : String(a).localeCompare(String(b)));

function assertUniqueName(all, name, exceptId) {
  const taken = all.some((r) => r.id !== exceptId && r.name.toLowerCase() === name.toLowerCase());
  if (taken) throw new HttpError(409, `A recipe named "${name}" already exists`);
}

export async function list(query) {
  const cuisine = queryString('cuisine', query.cuisine);
  const search = queryString('search', query.search)?.trim().toLowerCase();
  const sort = queryString('sort', query.sort) ?? 'name';
  const order = queryString('order', query.order) ?? 'asc';
  const page = queryInt('page', query.page, 1, 1, 100000);
  const limit = queryInt('limit', query.limit, 10, 1, 50);

  if (!SORT_FIELDS.includes(sort)) {
    throw new HttpError(400, `Cannot sort by "${sort}". Allowed: ${SORT_FIELDS.join(', ')}`);
  }
  if (!['asc', 'desc'].includes(order)) {
    throw new HttpError(400, 'order must be "asc" or "desc"');
  }

  let items = await repo.readAll();

  if (cuisine) {
    items = items.filter((r) => r.cuisine.toLowerCase() === cuisine.toLowerCase());
  }
  if (search) {
    items = items.filter((r) =>
      r.name.toLowerCase().includes(search) ||
      r.ingredients.some((i) => i.toLowerCase().includes(search)));
  }

  const dir = order === 'desc' ? -1 : 1;
  items = [...items].sort((a, b) => compare(a[sort], b[sort]) * dir);

  const totalItems = items.length;
  return {
    data: items.slice((page - 1) * limit, page * limit),   // [] when nothing matches
    pagination: { page, limit, totalItems, totalPages: Math.max(1, Math.ceil(totalItems / limit)) },
  };
}

export async function getById(id) {
  const recipe = (await repo.readAll()).find((r) => r.id === id);
  if (!recipe) throw notFound(id);
  return recipe;
}

export async function create(data) {
  const all = await repo.readAll();
  assertUniqueName(all, data.name);
  const recipe = { ...data, id: randomUUID() };
  all.push(recipe);
  await repo.writeAll(all);
  return recipe;
}

export async function replace(id, data) {
  const all = await repo.readAll();
  const index = all.findIndex((r) => r.id === id);
  if (index === -1) throw notFound(id);
  assertUniqueName(all, data.name, id);
  all[index] = { ...data, id };
  await repo.writeAll(all);
  return all[index];
}

export async function patch(id, changes) {
  const all = await repo.readAll();
  const index = all.findIndex((r) => r.id === id);
  if (index === -1) throw notFound(id);
  const merged = { ...all[index], ...changes, id };
  if (changes.name !== undefined) assertUniqueName(all, merged.name, id);
  all[index] = merged;
  await repo.writeAll(all);
  return merged;
}

export async function remove(id) {
  const all = await repo.readAll();
  const index = all.findIndex((r) => r.id === id);
  if (index === -1) throw notFound(id);
  all.splice(index, 1);
  await repo.writeAll(all);
}

export async function stats() {
  const all = await repo.readAll();
  const byCuisine = {};
  for (const r of all) byCuisine[r.cuisine] = (byCuisine[r.cuisine] ?? 0) + 1;
  const vegetarian = all.filter((r) => r.isVegetarian).length;
  const totalMinutes = all.reduce((sum, r) => sum + r.cookTimeMin, 0);
  return {
    totalRecipes: all.length,
    vegetarian,
    nonVegetarian: all.length - vegetarian,
    averageCookTimeMin: all.length ? Math.round(totalMinutes / all.length) : 0,
    byCuisine,
  };
}

export async function shoppingList(ids) {
  const all = await repo.readAll();
  const chosen = [];
  for (const id of [...new Set(ids)]) {
    const recipe = all.find((r) => r.id === id);
    if (!recipe) throw notFound(id);
    chosen.push(recipe);
  }

  const merged = new Map();
  for (const recipe of chosen) {
    for (const ingredient of recipe.ingredients) {
      const key = ingredient.toLowerCase();
      const entry = merged.get(key) ?? { item: ingredient, usedIn: [] };
      if (!entry.usedIn.includes(recipe.name)) entry.usedIn.push(recipe.name);
      merged.set(key, entry);
    }
  }

  return {
    recipes: chosen.map((r) => r.name),
    items: [...merged.values()].sort((a, b) => a.item.localeCompare(b.item)),
  };
}
