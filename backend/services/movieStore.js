import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const defaultDataDir = path.resolve(root, '../data');
const dataFile = process.env.MOVIE_DATA_FILE || path.join(defaultDataDir, 'movies.json');

export async function readMovies() {
  const data = await readFile(dataFile, 'utf8');
  const movies = JSON.parse(data);
  if (!Array.isArray(movies)) throw new Error('Movie storage must contain a JSON array.');
  return movies;
}
