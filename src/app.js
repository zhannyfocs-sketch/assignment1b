import express from 'express';
import path from 'node:path';
import { requestId } from './middleware/requestId.js';
import { requestLogger } from './middleware/logger.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { recipesRouter } from './routes/recipes.routes.js';

const PUBLIC_DIR = path.join(import.meta.dirname, '..', 'public');

export const app = express();

app.use(requestId);                          // give every request an id
app.use(requestLogger);                      // log every request
app.use(express.json());                     // parse JSON bodies
app.get('/', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));
app.use(express.static(PUBLIC_DIR));         // serve style.css, app.js
app.use('/api/recipes', recipesRouter);      // all recipe routes
app.use(notFound);                           // nothing matched → 404
app.use(errorHandler);                       // must be last
