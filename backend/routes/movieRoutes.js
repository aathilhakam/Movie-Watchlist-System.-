import { Router } from 'express';
import { readMovies } from '../services/movieStore.js';

const router = Router();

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
  try { const movie = (await readMovies()).find((m) => m.id === req.params.id); movie ? res.json(movie) : res.status(404).json({ error: 'Movie not found.' }); }
  catch (error) { next(error); }
});

export { router as movieRouter };
