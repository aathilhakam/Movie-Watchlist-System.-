import express from 'express';
import cors from 'cors';
import { movieRouter } from './routes/movieRoutes.js';
import statisticsRouter from './routes/statisticsRoutes.js';
import { readMovies } from './services/movieStore.js';

const app = express();
app.use(cors()); app.use(express.json({ limit: '1mb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/movies', movieRouter); app.use('/api/statistics', statisticsRouter);
app.use((req, res) => res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` }));
app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) return res.status(400).json({ error: 'Request body must be valid JSON.' });
  console.error(error);
  res.status(500).json({ error: 'Something went wrong while processing your request.' });
});
const port = Number(process.env.PORT || 4000);
readMovies().then(() => app.listen(port, () => console.log(`Movie Watchlist API listening on http://localhost:${port}`))).catch((error) => { console.error('Could not initialize movie storage:', error); process.exitCode = 1; });
