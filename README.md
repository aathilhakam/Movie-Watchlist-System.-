# Reelgood — Movie Watchlist & Review Management

A personal movie journal for organizing films, tracking viewing status, saving ratings and reviews, and exploring your viewing habits. The frontend communicates with an Express REST API; the backend stores every record in a local JSON file.

## Features

- Public read-only movie browsing with title, year, genre, runtime, director, poster URL and description.
- Owner-password-protected movie deletion with a short-lived, single-use authorization token.
- Planned, watching and watched statuses. Marking a movie watched records the date; changing it back clears that date.
- Personal ratings (1–10), reviews and favourites.
- Search by title, filters for genre/year/status/minimum rating, and sorting.
- Dashboard summaries and recent/top-rated lists calculated from stored records.
- Insights for genre mix, watched films by month, rating distribution and total watch time.
- Responsive dark interface with empty, loading, error and success states.

## Technology

React, Vite, Tailwind CSS, React Router, Axios, Recharts and Lucide React; Node.js and Express; asynchronous local JSON persistence. Public browsing does not require login.

## Project structure

```text
backend/
  data/movies.json
  routes/                 # movie and statistics REST endpoints
  services/                # movie storage and deletion authorization
  test/                    # backend authorization and API tests
  utils/validation.js
  server.js
frontend/
  src/App.jsx             # pages, navigation and reusable UI
  src/services/api.js
  src/styles.css
```

## Run locally

Use Node.js 20 or later. Open two terminals from the project root.

Backend:

```bash
cd backend
npm install
npm run dev
```

The API listens on `http://localhost:4000`. The JSON file is initialized at `backend/data/movies.json` when needed. To use another port, set `PORT` before starting the backend. Deletion authorization stays unavailable until `DELETE_PASSWORD` is set in the backend environment.

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The frontend uses `http://localhost:4000/api` by default. Set `VITE_API_URL` at build/dev time to change it, for example `VITE_API_URL=http://localhost:4000/api`.

## REST API

All request and response bodies use JSON.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Backend health check |
| GET | `/api/movies` | List movies; optional `search`, `genre`, `year`, `status`, `rating` (minimum), `favorite=true`, and `sort` (`title`, `year`, `rating`, `added`) query parameters |
| GET | `/api/movies/:id` | Get one movie |
| POST | `/api/movies/:id/deletion-authorization` | Verify owner password and issue a movie-bound token |
| DELETE | `/api/movies/:id` | Delete with the token in `x-delete-authorization` |
| GET | `/api/statistics` | Calculated collection and viewing statistics |

Movie creation and editing are disabled for the public demo. API write requests other than password verification and a movie deletion attempt return `403`. A deletion attempt without a valid authorization token also returns `403`.

Password verification requires a non-empty JSON password:

```json
{
  "password": "entered by the owner"
}
```

A successful verification response contains a cryptographically random token and its expiry. The backend stores only the token hash, binds it to the requested movie, and expires it after two minutes or immediately after one successful use. Tokens are held in backend memory and are never saved in browser storage.

Configure `DELETE_PASSWORD` only in the backend host's environment settings. Enter the owner password supplied for this feature directly in that hosting dashboard; do not put its actual value in source files, README examples, frontend/Vite variables, GitHub or logs. Set `DELETE_PASSWORD` to a different value there whenever the owner changes it. Use HTTPS for the deployed frontend and API.

## Storage and integrity

The backend reads and writes `backend/data/movies.json` by default. Set `MOVIE_DATA_FILE` to a durable path when the hosting platform provides a persistent disk; copy the existing movie file to that disk before switching paths. Writes are serialized, written to a temporary file and atomically renamed into place. Keep backups of the JSON file. Deletion tokens and password-failure counters are kept in process memory, so run a single backend instance; restarting it invalidates outstanding tokens. Use shared storage/rate limiting before scaling to multiple instances.

## Testing and API checks

Install dependencies in each package first. Run `npm test` in `backend` to check read-only API permissions, password failures, missing configuration, rate limiting, token expiry/replay/movie binding, and successful deletion using temporary fixture data. Run `npm run build` in `frontend` to build the UI.

## Demonstration flow

1. Start the backend and frontend.
2. Browse the dashboard, collection, movie details, search/filters and insights.
3. To delete, select a movie, confirm the title, enter the owner password and verify. The owner password is sent only to the backend over HTTPS; the server then issues a one-time token for that movie.

## Deploy

**Render/backend:** Deploy the `backend` directory as a Node web service using `npm start`. In Render’s Environment settings, add `DELETE_PASSWORD` and enter the owner password there manually. Never add it to this repository or a Vercel `VITE_*` variable. Use HTTPS and keep one service instance while authorizations and rate limits are held in memory. If using a persistent disk, copy `backend/data/movies.json` onto it first, mount it, and set `MOVIE_DATA_FILE` to that copied file’s absolute path.

**Vercel/frontend:** Set `VITE_API_URL` to the deployed backend API URL ending in `/api`, then redeploy the frontend. The frontend contains no configured password; the owner enters it in the password dialog when authorizing a deletion.
