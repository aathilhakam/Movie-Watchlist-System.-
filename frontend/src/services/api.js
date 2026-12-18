import axios from 'axios';
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api', headers: { 'Content-Type': 'application/json' } });
export const getMovies = (params = {}) => api.get('/movies', { params }).then(r => r.data);
export const getMovie = id => api.get(`/movies/${id}`).then(r => r.data);
export const saveMovie = (movie, id) => (id ? api.put(`/movies/${id}`, movie) : api.post('/movies', movie)).then(r => r.data);
export const deleteMovie = id => api.delete(`/movies/${id}`);
export const getStatistics = () => api.get('/statistics').then(r => r.data);
export const errorMessage = error => error.response?.data?.error || 'Could not reach the movie library. Is the backend running?';
