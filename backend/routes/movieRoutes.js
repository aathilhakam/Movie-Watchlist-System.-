import { Router } from 'express';
import { readMovies, writeMovies } from '../services/movieStore.js';
import { authorizeMovieDeletion, consumeMovieDeletionAuthorization } from '../services/deleteAuthorization.js';

const router = Router();
const fail = (res, status, message, details) => res.status(status).json({ error: message, ...(details ? { details } : {}) });

router.get('/', async (req, res, next) => {
  try {
    let movies = await readMovies();
    const { search, genre, year, status, rating, favorite, sort } = req.query;
    if (search) movies = movies.filter((m) => m.title.toLowerCase().includes(search.toLowerCase()));
    if (genre) movies = movies.filter((m) => m.genre.toLowerCase() === genre.toLowerCase());
    if (year) movies = movies.filter((m) => String(m.year) === year);
    if (status) movies = movies.filter((m) => m.status === status);
    if (rating) movies = movies.filter((m) => Number(m.rating) >= Number(rating));
    if (favorite === 'true') movies = movies.filter((m) => m.favorite);
    const sorters = { title: (a,b) => a.title.localeCompare(b.title), year: (a,b) => b.year-a.year, rating: (a,b) => (b.rating||0)-(a.rating||0), added: (a,b) => new Date(b.addedAt)-new Date(a.addedAt) };
    if (sorters[sort]) movies.sort(sorters[sort]);
    res.json(movies);
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try { const movie = (await readMovies()).find((m) => m.id === req.params.id); movie ? res.json(movie) : fail(res, 404, 'Movie not found.'); }
  catch (error) { next(error); }
});

router.post('/:id/deletion-authorization', async (req, res, next) => {
  try {
    if (!(await readMovies()).some((movie) => movie.id === req.params.id)) return fail(res, 404, 'Movie not found.');
    const result = authorizeMovieDeletion(req.params.id, req.body?.password, req.ip);
    if (result.status !== 200) return fail(res, result.status, result.error);
    res.json({ token: result.token, expiresAt: result.expiresAt });
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const token = req.get('x-delete-authorization') || req.get('authorization')?.replace(/^Bearer\s+/i, '');
    const authorization = consumeMovieDeletionAuthorization(req.params.id, token);
    if (authorization.status !== 200) return fail(res, authorization.status, authorization.error);
    const movies = await readMovies();
    const remaining = movies.filter((movie) => movie.id !== req.params.id);
    if (movies.length === remaining.length) return fail(res, 404, 'Movie not found.');
    await writeMovies(remaining);
    res.json({ message: 'Movie deleted successfully.' });
  }
  catch (error) { next(error); }
});

export { router as movieRouter };
