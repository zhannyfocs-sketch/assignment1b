import { Router } from 'express';
import * as c from '../controllers/recipes.controller.js';
import { validateRecipe, validateShoppingList } from '../middleware/validate.js';
import { HttpError } from '../utils/HttpError.js';

function methodNotAllowed(allow) {
  return (req, res, next) => {
    res.set('Allow', allow);
    next(new HttpError(405, `Method ${req.method} is not allowed on this endpoint`));
  };
}

export const recipesRouter = Router();

recipesRouter.get('/', c.list);
recipesRouter.post('/', validateRecipe('full'), c.create);
recipesRouter.all('/', methodNotAllowed('GET, POST'));

recipesRouter.get('/stats', c.stats);
recipesRouter.all('/stats', methodNotAllowed('GET'));
recipesRouter.post('/shopping-list', validateShoppingList, c.shoppingList);
recipesRouter.all('/shopping-list', methodNotAllowed('POST'));

recipesRouter.get('/:id', c.getById);
recipesRouter.put('/:id', validateRecipe('full'), c.replace);
recipesRouter.patch('/:id', validateRecipe('partial'), c.patch);
recipesRouter.delete('/:id', c.remove);
recipesRouter.all('/:id', methodNotAllowed('GET, PUT, PATCH, DELETE'));
