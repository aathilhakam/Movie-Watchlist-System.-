import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const defaultDataDir = path.resolve(root, '../data');
const dataFile = process.env.MOVIE_DATA_FILE || path.join(defaultDataDir, 'movies.json');
const dataDir = path.dirname(dataFile);
let writes = Promise.resolve();

export async function readMovies() {
  await mkdir(dataDir, { recursive: true });
  try {
    const data = await readFile(dataFile, 'utf8');
    const movies = JSON.parse(data);
    if (!Array.isArray(movies)) throw new Error('Movie storage must contain a JSON array.');
    return movies;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await writeFile(dataFile, '[]\n', 'utf8');
    return [];
  }
}

export function writeMovies(movies) {
  const operation = writes.then(async () => {
    await mkdir(dataDir, { recursive: true });
    const temporary = `${dataFile}.${process.pid}.tmp`;
    await writeFile(temporary, `${JSON.stringify(movies, null, 2)}\n`, 'utf8');
    await rename(temporary, dataFile);
  });
  writes = operation.catch(() => {});
  return operation;
}
