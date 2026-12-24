import { HttpError } from '../utils/HttpError.js';

const LABELS = {
  400: 'Bad Request',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
};

export function notFound(req, res) {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({
      error: 'Not Found',
      message: `Route ${req.method} ${req.originalUrl} does not exist`,
      requestId: req.id,
    });
  }
  res.status(404).type('html').send('<h1>404 - Page Not Found</h1><p><a href="/">Back to Recipe Box</a></p>');
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Request body must be valid JSON',
      requestId: req.id,
    });
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: err.details ? 'Validation failed' : LABELS[err.status] ?? 'Error',
      message: err.message,
      ...(err.details && { details: err.details }),
      requestId: req.id,
    });
  }

  console.error(`[${req.id}] Unexpected error:`, err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: 'Something went wrong on the server',
    requestId: req.id,
  });
}
