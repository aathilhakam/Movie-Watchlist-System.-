# Reelgood — Movie Watchlist & Review Management

A personal movie journal for organizing films, tracking viewing status, saving ratings and reviews, and exploring your viewing habits. The frontend communicates with an Express REST API; the backend stores every record in a local JSON file.

## Features

- Full movie CRUD with title, year, genre, runtime, director, poster URL and description.
- Planned, watching and watched statuses. Marking a movie watched records the date; changing it back clears that date.
- Personal ratings (1–10), reviews and favourites.
- Search by title, filters for genre/year/status/minimum rating, and sorting.
- Dashboard summaries and recent/top-rated lists calculated from stored records.
- Insights for genre mix, watched films by month, rating distribution and total watch time.
- Responsive dark interface with empty, loading, error and success states.

## Technology

React, Vite, Tailwind CSS, React Router, Axios, Recharts and Lucide React; Node.js and Express; asynchronous local JSON persistence. There is no login, database or external movie data integration.

## Project structure

```text
backend/
  data/movies.json
  routes/                 # movie and statistics REST endpoints
  services/movieStore.js  # serialized atomic JSON writes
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

The API listens on `http://localhost:4000`. The JSON file is initialized at `backend/data/movies.json` when needed. To use another port, set `PORT` before starting the backend.

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The frontend uses `http://localhost:4000/api` by default. Set `VITE_API_URL` at build/dev time to change it, for example `VITE_API_URL=http://localhost:4000/api`.

## REST API

All request and response bodies use JSON, except `DELETE`, which returns `204 No Content`.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Backend health check |
| GET | `/api/movies` | List movies; optional `search`, `genre`, `year`, `status`, `rating` (minimum), `favorite=true`, and `sort` (`title`, `year`, `rating`, `added`) query parameters |
| GET | `/api/movies/:id` | Get one movie |
| POST | `/api/movies` | Create a movie |
| PUT | `/api/movies/:id` | Update movie fields |
| DELETE | `/api/movies/:id` | Delete a movie |
| GET | `/api/statistics` | Calculated collection and viewing statistics |

Required create fields are `title`, `year`, `genre`, and `duration`. Optional fields include `director`, `posterUrl`, `description`, `status`, `rating`, `review`, and boolean `favorite`. Status values are `PLANNED`, `WATCHING` and `WATCHED`. Ratings may be omitted/null or between 1 and 10. Invalid data returns `400` with field details; missing movie IDs return `404`.

Example create request:

```json
{
  "title": "In the Mood for Love",
  "year": 2000,
  "genre": "Romance",
  "duration": 98,
  "status": "PLANNED",
  "favorite": false
}
```

## Storage and integrity

The backend reads and writes `backend/data/movies.json`. Writes are serialized, written to a temporary file and atomically renamed into place to avoid overlapping requests corrupting the file. The file is initialized automatically if missing. Keep the JSON file when backing up the collection.

## Testing and API checks

Install dependencies in each package first. Run `npm run build` in `frontend` to validate and build the UI. Start the API with `npm run dev` in `backend`, then use Postman or curl against the endpoints above. Verify persistence by creating a movie, restarting the backend, and retrieving it again. No test suite is currently included.

## Demonstration flow

1. Start the backend and frontend.
2. Add a film with its title, year, genre and runtime.
3. Open it, add a rating/review, toggle favourite, and change its status to watched.
4. Search/filter the collection and visit the dashboard and insights page to see the calculated totals and charts.
5. Restart the backend and confirm the movie remains in the collection.
