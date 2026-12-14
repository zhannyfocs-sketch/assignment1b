import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getAll, getById, create } from './storage.js';
import { validateRecipe, toRecipe } from './validate.js';

const PUBLIC_DIR = path.join(import.meta.dirname, '..', 'public');

const STATIC_FILES = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/style.css': { file: 'style.css', type: 'text/css; charset=utf-8' },
  '/app.js': { file: 'app.js', type: 'text/javascript; charset=utf-8' },
};
export function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

async function sendFile(res, fileName, contentType) {
  const content = await readFile(path.join(PUBLIC_DIR, fileName));
  res.writeHead(200, { 'Content-Type': contentType });
  res.end(content);
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}
export async function handleRequest(req, res) {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
  const method = req.method;
  const parts = pathname.split('/').filter(Boolean);

  if (method === 'GET' && STATIC_FILES[pathname]) {
    const { file, type } = STATIC_FILES[pathname];
    return sendFile(res, file, type);
  }
  if (parts[0] === 'api' && parts[1] === 'recipes' && parts.length === 2) {
    if (method === 'GET') {
      let recipes = await getAll();
      const cuisine = searchParams.get('cuisine');
      if (cuisine) {
        recipes = recipes.filter(
          (recipe) => recipe.cuisine.toLowerCase() === cuisine.toLowerCase()
        );
      }
      return sendJson(res, 200, recipes);
    }

    if (method === 'POST') {
      const text = await readBody(req);

      let data;
      try {
        data = JSON.parse(text);
      } catch {
        return sendJson(res, 400, { error: 'Request body must be valid JSON' });
      }

      const error = validateRecipe(data);
      if (error) {
        return sendJson(res, 400, { error });
      }

      const newRecipe = await create(toRecipe(data));
      return sendJson(res, 201, newRecipe);
    }
    return sendJson(
      res,
      405,
      { error: `Method ${method} is not allowed on ${pathname}` },
      { Allow: 'GET, POST' }
    );
  }
  if (parts[0] === 'api' && parts[1] === 'recipes' && parts.length === 3) {
    const id = parts[2];
    if (method === 'GET') {
      const recipe = await getById(id);
      if (!recipe) {
        return sendJson(res, 404, { error: `Recipe with id ${id} not found` });
      }
      return sendJson(res, 200, recipe);
    }
    return sendJson(
      res,
      405,
      { error: `Method ${method} is not allowed on ${pathname}` },
      { Allow: 'GET' }
    );
  }
  if (pathname.startsWith('/api')) {
    return sendJson(res, 404, { error: `Route ${method} ${pathname} not found` });
  }
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end('<h1>404 - Page Not Found</h1><p><a href="/">Back to Recipe Box</a></p>');
}