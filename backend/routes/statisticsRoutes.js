import { Router } from 'express';
import { readMovies } from '../services/movieStore.js';

const router = Router();
router.get('/', async (_req, res, next) => {
  try {
    const movies = await readMovies(); const watched = movies.filter((m) => m.status === 'WATCHED');
    const groups = (items, key) => Object.entries(items.reduce((acc, item) => { const label = key(item); acc[label] = (acc[label] || 0) + 1; return acc; }, {})).map(([name, value]) => ({ name, value }));
    const months = groups(watched.filter((m) => m.watchedAt), (m) => m.watchedAt.slice(0, 7)).sort((a,b) => a.name.localeCompare(b.name));
    const ratings = groups(movies.filter((m) => m.rating != null), (m) => String(Math.floor(m.rating)));
    res.json({ totalMovies: movies.length, watchedMovies: watched.length, plannedMovies: movies.filter((m) => m.status === 'PLANNED').length, watchingMovies: movies.filter((m) => m.status === 'WATCHING').length, favoriteMovies: movies.filter((m) => m.favorite).length, averageRating: movies.filter((m) => m.rating != null).length ? Number((movies.reduce((sum,m) => sum + (m.rating || 0),0) / movies.filter((m) => m.rating != null).length).toFixed(1)) : 0, watchTimeHours: Number((watched.reduce((sum,m) => sum + Number(m.duration || 0),0)/60).toFixed(1)), genreDistribution: groups(movies, (m) => m.genre), watchedByMonth: months, ratingDistribution: ratings });
  } catch (error) { next(error); }
});
export default router;
