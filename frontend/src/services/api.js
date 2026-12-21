import axios from 'axios';

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const isProduction = import.meta.env.PROD;
const api = axios.create({
  baseURL: configuredApiUrl || (isProduction ? '/api' : 'http://localhost:4000/api'),
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

export const getMovies = (params = {}) => api.get('/movies', { params }).then(r => r.data);
export const getMovie = id => api.get(`/movies/${id}`).then(r => r.data);
export const authorizeMovieDeletion = (id, password) => api.post(`/movies/${id}/deletion-authorization`, { password }).then(r => r.data);
export const deleteMovie = (id, token) => api.delete(`/movies/${id}`, { headers: { 'x-delete-authorization': token } });
export const getStatistics = () => api.get('/statistics').then(r => r.data);
export const errorMessage = error => {
  if (error.response) return error.response.data?.error || `API request failed (${error.response.status} ${error.response.statusText || ''}).`.trim();
  if (error.request) return `Could not reach the movie library at ${error.config?.baseURL || 'the configured API'}: ${error.message}. Check that the backend is running and the API URL is correct.`;
  return error.message || 'The movie library request could not be prepared.';
};
