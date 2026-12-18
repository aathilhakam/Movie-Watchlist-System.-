import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const ownerPassword = 'test-owner-password-not-production';
const fixtureMovies = [
  { id: 'film-1', title: 'Fixture One', year: 2020, genre: 'Drama', duration: 100, director: '', posterUrl: '', description: '', status: 'PLANNED', rating: null, review: '', favorite: false, addedAt: '2020-01-01T00:00:00.000Z', watchedAt: null },
  { id: 'film-2', title: 'Fixture Two', year: 2021, genre: 'Comedy', duration: 110, director: '', posterUrl: '', description: '', status: 'WATCHED', rating: 8, review: '', favorite: true, addedAt: '2021-01-01T00:00:00.000Z', watchedAt: '2021-02-01T00:00:00.000Z' },
];
let tempDir;
let server;
let baseUrl;

before(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), 'reelgood-password-delete-'));
  process.env.MOVIE_DATA_FILE = path.join(tempDir, 'movies.json');
  process.env.DELETE_PASSWORD = ownerPassword;
  await writeFile(process.env.MOVIE_DATA_FILE, `${JSON.stringify(fixtureMovies)}\n`);
  const { app } = await import('../server.js');
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (tempDir) await rm(tempDir, { recursive: true, force: true });
  delete process.env.MOVIE_DATA_FILE;
  delete process.env.DELETE_PASSWORD;
});

async function request(pathname, options = {}, ip = '198.51.100.10') {
  return fetch(`${baseUrl}${pathname}`, {
    ...options,
    headers: { 'x-forwarded-for': ip, ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
  });
}

test('public reads remain open; other writes are blocked; only a movie-bound password token deletes', async (t) => {
  const moviesResponse = await request('/movies');
  assert.equal(moviesResponse.status, 200);
  assert.equal((await moviesResponse.json()).length, 2);
  assert.equal((await request('/movies/film-1')).status, 200);
  assert.equal((await request('/statistics')).status, 200);

  for (const [method, pathname, body] of [
    ['POST', '/movies', '{}'],
    ['PUT', '/movies/film-1', '{}'],
    ['PATCH', '/movies/film-1', '{}'],
  ]) {
    const response = await request(pathname, { method, body });
    assert.equal(response.status, 403, `${method} writes are blocked`);
  }
  assert.equal((await request('/movies/film-1', { method: 'DELETE' })).status, 403, 'direct DELETE is denied');
  assert.equal((await request('/movies/film-1', { method: 'DELETE', headers: { 'x-delete-authorization': 'forged-token' } })).status, 403);

  await t.test('empty, incorrect, and unconfigured passwords fail with clear statuses', async () => {
    const empty = await request('/movies/film-1/deletion-authorization', { method: 'POST', body: JSON.stringify({ password: '' }) });
    assert.equal(empty.status, 400);
    const wrong = await request('/movies/film-1/deletion-authorization', { method: 'POST', body: JSON.stringify({ password: 'wrong' }) });
    assert.equal(wrong.status, 401);
    assert.equal((await wrong.json()).error, 'Incorrect password. Please try again.');
    const beforeConfigRemoval = await request('/movies/film-1/deletion-authorization', { method: 'POST', body: JSON.stringify({ password: ownerPassword }) }, '198.51.100.14');
    const pendingAuthorization = await beforeConfigRemoval.json();
    delete process.env.DELETE_PASSWORD;
    const unavailable = await request('/movies/film-1/deletion-authorization', { method: 'POST', body: JSON.stringify({ password: ownerPassword }) }, '198.51.100.11');
    assert.equal(unavailable.status, 503);
    assert.equal((await unavailable.json()).error, 'Deletion authorization is currently unavailable. Please contact the owner.');
    const unavailableDelete = await request('/movies/film-1', { method: 'DELETE', headers: { 'x-delete-authorization': pendingAuthorization.token } }, '198.51.100.14');
    assert.equal(unavailableDelete.status, 503, 'a token cannot delete after backend password configuration is removed');
    process.env.DELETE_PASSWORD = ownerPassword;
  });

  await t.test('five failed attempts trigger a visitor rate limit', async () => {
    const statuses = [];
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request('/movies/film-1/deletion-authorization', { method: 'POST', body: JSON.stringify({ password: `incorrect-${attempt}` }) }, '198.51.100.12');
      statuses.push(response.status);
    }
    assert.deepEqual(statuses, [401, 401, 401, 401, 429]);
    const blocked = await request('/movies/film-1/deletion-authorization', { method: 'POST', body: JSON.stringify({ password: ownerPassword }) }, '198.51.100.12');
    assert.equal(blocked.status, 429);
    assert.equal((await blocked.json()).error, 'Too many failed attempts. Please try again later.');
  });

  await t.test('a token expires, cannot authorize another movie, and is single-use', async () => {
    const { authorizeMovieDeletion, consumeMovieDeletionAuthorization } = await import('../services/deleteAuthorization.js');
    const issuedAt = Date.now();
    const expired = authorizeMovieDeletion('film-1', ownerPassword, 'expiry-test', issuedAt);
    const expiredResult = consumeMovieDeletionAuthorization('film-1', expired.token, Date.parse(expired.expiresAt) + 1);
    assert.equal(expiredResult.status, 401);
    assert.equal(expiredResult.error, 'Your authorization has expired. Please verify again.');

    const authorizationResponse = await request('/movies/film-1/deletion-authorization', { method: 'POST', body: JSON.stringify({ password: ownerPassword }) }, '198.51.100.13');
    assert.equal(authorizationResponse.status, 200);
    const authorization = await authorizationResponse.json();
    assert.ok(authorization.token);
    assert.ok(Date.parse(authorization.expiresAt) > Date.now());
    assert.ok(!JSON.stringify(authorization).includes(ownerPassword), 'the configured password is never returned');

    const wrongMovie = await request('/movies/film-2', { method: 'DELETE', headers: { 'x-delete-authorization': authorization.token } }, '198.51.100.13');
    assert.equal(wrongMovie.status, 403);
    assert.equal(JSON.parse(await readFile(process.env.MOVIE_DATA_FILE, 'utf8')).length, 2);

    const deleted = await request('/movies/film-1', { method: 'DELETE', headers: { 'x-delete-authorization': authorization.token } }, '198.51.100.13');
    assert.equal(deleted.status, 200);
    assert.equal((await deleted.json()).message, 'Movie deleted successfully.');
    assert.deepEqual(JSON.parse(await readFile(process.env.MOVIE_DATA_FILE, 'utf8')).map((movie) => movie.id), ['film-2']);

    const replay = await request('/movies/film-1', { method: 'DELETE', headers: { 'x-delete-authorization': authorization.token } }, '198.51.100.13');
    assert.equal(replay.status, 403);
  });
});
