import express from 'express';
import path from 'node:path';
import { requestId } from './middleware/requestId.js';
import { requestLogger } from './middleware/logger.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { recipesRouter } from './routes/recipes.routes.js';

const PUBLIC_DIR = path.join(import.meta.dirname, '..', 'public');

export const app = express();

app.use(requestId);
app.use(requestLogger);
app.use(express.json());
app.get('/', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));
app.use(express.static(PUBLIC_DIR));
app.use('/api/recipes', recipesRouter);
app.use(notFound);
app.use(errorHandler);
