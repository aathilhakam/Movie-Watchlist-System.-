const statuses = ['PLANNED', 'WATCHING', 'WATCHED'];

export function validateMovie(input, { partial = false } = {}) {
  const errors = {};
  const has = (key) => Object.prototype.hasOwnProperty.call(input, key);
  if (!partial || has('title')) {
    if (typeof input.title !== 'string' || !input.title.trim()) errors.title = 'Title is required.';
    else if (input.title.trim().length > 160) errors.title = 'Title must be 160 characters or fewer.';
  }
  if (!partial || has('year')) {
    const year = Number(input.year);
    if (!Number.isInteger(year) || year < 1888 || year > new Date().getFullYear() + 10) errors.year = 'Enter a valid release year.';
  }
  if (!partial || has('genre')) {
    if (typeof input.genre !== 'string' || !input.genre.trim()) errors.genre = 'Genre is required.';
    else if (input.genre.trim().length > 60) errors.genre = 'Genre must be 60 characters or fewer.';
  }
  if (!partial || has('duration')) {
    const duration = Number(input.duration);
    if (!Number.isInteger(duration) || duration < 1 || duration > 1000) errors.duration = 'Duration must be a positive number of minutes.';
  }
  if (has('rating') || !partial) {
    if (input.rating !== null && input.rating !== '' && input.rating !== undefined) {
      if (!Number.isFinite(Number(input.rating)) || Number(input.rating) < 1 || Number(input.rating) > 10) errors.rating = 'Rating must be between 1 and 10.';
    }
  }
  if (has('status') || !partial) {
    if (!statuses.includes(input.status ?? 'PLANNED')) errors.status = 'Status must be PLANNED, WATCHING or WATCHED.';
  }
  for (const key of ['director', 'posterUrl', 'description', 'review']) {
    if (has(key) && input[key] != null && typeof input[key] !== 'string') errors[key] = `${key} must be text.`;
  }
  if (has('posterUrl') && input.posterUrl) {
    try { const url = new URL(input.posterUrl); if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) throw new Error(); }
    catch { errors.posterUrl = 'Enter a valid http or https poster URL.'; }
  }
  if (has('watchedAt') && input.watchedAt !== null && input.watchedAt !== '' && Number.isNaN(Date.parse(input.watchedAt))) errors.watchedAt = 'Enter a valid watched date.';
  if (has('favorite') && typeof input.favorite !== 'boolean') errors.favorite = 'Favourite must be true or false.';
  return errors;
}

export { statuses };
