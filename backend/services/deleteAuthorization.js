import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const tokenLifetimeMs = 2 * 60 * 1000;
const maxFailures = 5;
const failureWindowMs = 15 * 60 * 1000;
const authorizations = new Map();
const failuresByIp = new Map();

const digest = value => createHash('sha256').update(value).digest();

function cleanExpired(now, preserveTokenHash) {
  for (const [tokenHash, record] of authorizations) {
    if (tokenHash !== preserveTokenHash && record.expiresAt <= now) authorizations.delete(tokenHash);
  }
  for (const [ip, record] of failuresByIp) {
    if (record.blockedUntil <= now && record.windowStartedAt + failureWindowMs <= now) failuresByIp.delete(ip);
  }
}

export function authorizeMovieDeletion(movieId, password, ip, now = Date.now()) {
  cleanExpired(now);
  const configuredPassword = process.env.DELETE_PASSWORD;
  if (!configuredPassword) {
    return { status: 503, error: 'Deletion authorization is currently unavailable. Please contact the owner.' };
  }
  if (typeof password !== 'string' || password.trim().length === 0) {
    return { status: 400, error: 'Password is required.' };
  }

  const attempt = failuresByIp.get(ip);
  if (attempt?.blockedUntil > now) {
    return { status: 429, error: 'Too many failed attempts. Please try again later.' };
  }
  if (attempt && now - attempt.windowStartedAt >= failureWindowMs) failuresByIp.delete(ip);

  const submittedHash = digest(password);
  const configuredHash = digest(configuredPassword);
  if (!timingSafeEqual(submittedHash, configuredHash)) {
    const current = failuresByIp.get(ip);
    const next = current && now - current.windowStartedAt < failureWindowMs
      ? current
      : { count: 0, windowStartedAt: now, blockedUntil: 0 };
    next.count += 1;
    if (next.count >= maxFailures) next.blockedUntil = now + failureWindowMs;
    failuresByIp.set(ip, next);
    return next.blockedUntil > now
      ? { status: 429, error: 'Too many failed attempts. Please try again later.' }
      : { status: 401, error: 'Incorrect password. Please try again.' };
  }

  failuresByIp.delete(ip);
  const token = randomBytes(32).toString('base64url');
  const expiresAt = now + tokenLifetimeMs;
  authorizations.set(digest(token).toString('hex'), { movieId, expiresAt, passwordFingerprint: configuredHash.toString('hex') });
  return { status: 200, token, expiresAt: new Date(expiresAt).toISOString() };
}

export function consumeMovieDeletionAuthorization(movieId, token, now = Date.now()) {
  if (typeof token !== 'string' || token.length === 0) {
    return { status: 403, error: 'Movie deletion requires owner authorization.' };
  }
  const tokenHash = digest(token).toString('hex');
  cleanExpired(now, tokenHash);
  const authorization = authorizations.get(tokenHash);
  if (!authorization) {
    return { status: 403, error: 'Movie deletion requires a valid owner authorization.' };
  }
  const configuredPassword = process.env.DELETE_PASSWORD;
  if (!configuredPassword) {
    return { status: 503, error: 'Deletion authorization is currently unavailable. Please contact the owner.' };
  }
  if (authorization.expiresAt <= now) {
    authorizations.delete(tokenHash);
    return { status: 401, error: 'Your authorization has expired. Please verify again.' };
  }
  const activeFingerprint = digest(configuredPassword).toString('hex');
  if (authorization.passwordFingerprint !== activeFingerprint) {
    authorizations.delete(tokenHash);
    return { status: 403, error: 'Movie deletion requires a valid owner authorization.' };
  }
  if (authorization.movieId !== movieId) {
    return { status: 403, error: 'This authorization is for a different movie.' };
  }
  authorizations.delete(tokenHash);
  return { status: 200 };
}

export const authorizationInternals = { maxFailures, tokenLifetimeMs, failureWindowMs };
