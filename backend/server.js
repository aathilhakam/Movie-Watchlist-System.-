import express from 'express';
import cors from 'cors';
import { pathToFileURL } from 'node:url';
import { movieRouter } from './routes/movieRoutes.js';
import statisticsRouter from './routes/statisticsRoutes.js';
import { readMovies } from './services/movieStore.js';

export const app = express();
app.set('trust proxy', 1);
app.use(cors()); app.use(express.json({ limit: '1mb' }));
app.use('/api', (req, res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  const pathname = req.path;
  const passwordAuthorization = req.method === 'POST' && /^\/movies\/[^/]+\/deletion-authorization\/?$/.test(pathname);
  const authorizedDelete = req.method === 'DELETE' && /^\/movies\/[^/]+\/?$/.test(pathname);
  if (passwordAuthorization || authorizedDelete) return next();
  return res.status(403).json({ error: 'This public demo is read-only. Owner authorization is required for movie deletion.' });
});
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/movies', movieRouter); app.use('/api/statistics', statisticsRouter);
app.use((req, res) => res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` }));
app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) return res.status(400).json({ error: 'Request body must be valid JSON.' });
  console.error(error);
  res.status(error.status || 500).json({ error: error.status ? error.message : 'Something went wrong while processing your request.' });
});

export async function startServer(port = Number(process.env.PORT || 4000)) {
  await readMovies();
  return app.listen(port, () => console.log(`Movie Watchlist API listening on http://localhost:${port}`));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  startServer().catch((error) => { console.error('Could not initialize movie storage:', error); process.exitCode = 1; });
}
