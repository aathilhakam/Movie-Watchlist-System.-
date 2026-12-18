import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { readMovies, writeMovies } from '../services/movieStore.js';
import { statuses, validateMovie } from '../utils/validation.js';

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

router.post('/', async (req, res, next) => {
  try {
    const errors = validateMovie(req.body);
    if (Object.keys(errors).length) return fail(res, 400, 'Please correct the movie details.', errors);
    const movies = await readMovies();
    const now = new Date().toISOString();
    const status = req.body.status ?? 'PLANNED';
    const movie = { id: randomUUID(), title: req.body.title.trim(), year: Number(req.body.year), genre: req.body.genre.trim(), duration: Number(req.body.duration), director: req.body.director?.trim() ?? '', posterUrl: req.body.posterUrl?.trim() ?? '', description: req.body.description?.trim() ?? '', status, rating: req.body.rating === '' || req.body.rating == null ? null : Number(req.body.rating), review: req.body.review?.trim() ?? '', favorite: req.body.favorite ?? false, addedAt: now, watchedAt: status === 'WATCHED' ? (req.body.watchedAt || now) : null };
    movies.push(movie); await writeMovies(movies); res.status(201).json(movie);
  } catch (error) { next(error); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const errors = validateMovie(req.body, { partial: true });
    if (Object.keys(errors).length) return fail(res, 400, 'Please correct the movie details.', errors);
    const movies = await readMovies(); const index = movies.findIndex((m) => m.id === req.params.id);
    if (index < 0) return fail(res, 404, 'Movie not found.');
    const old = movies[index]; const nextMovie = { ...old, ...req.body };
    for (const key of ['title','genre','director','posterUrl','description','review']) if (typeof nextMovie[key] === 'string') nextMovie[key] = nextMovie[key].trim();
    if (req.body.year !== undefined) nextMovie.year = Number(req.body.year);
    if (req.body.duration !== undefined) nextMovie.duration = Number(req.body.duration);
    if (req.body.rating !== undefined) nextMovie.rating = req.body.rating === '' || req.body.rating === null ? null : Number(req.body.rating);
    if (nextMovie.status === 'WATCHED' && old.status !== 'WATCHED') nextMovie.watchedAt = req.body.watchedAt || new Date().toISOString();
    else if (nextMovie.status !== 'WATCHED') nextMovie.watchedAt = null;
    else if (req.body.watchedAt !== undefined) nextMovie.watchedAt = req.body.watchedAt || null;
    movies[index] = nextMovie; await writeMovies(movies); res.json(nextMovie);
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try { const movies = await readMovies(); const remaining = movies.filter((m) => m.id !== req.params.id); if (movies.length === remaining.length) return fail(res, 404, 'Movie not found.'); await writeMovies(remaining); res.status(204).end(); }
  catch (error) { next(error); }
});

export { router as movieRouter, statuses };
