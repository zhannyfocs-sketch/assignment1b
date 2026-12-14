import http from 'node:http';
import { handleRequest, sendJson } from './modules/router.js';
import { logRequest } from './modules/logger.js';

const PORT = process.env.PORT ?? 3000;

const server = http.createServer(async (req, res) => {
  logRequest(req, res);

  try {
    await handleRequest(req, res);
  } catch (err) {
    console.error('Unexpected error:', err);

    if (!res.headersSent) {
      sendJson(res, 500, { error: 'Internal Server Error' });
    } else {
      res.end();
    }
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});