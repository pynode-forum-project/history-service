# History Service

This service records and serves user view history for posts. It is a small Node.js/Express service using MongoDB for storage and calls the Post Service to enrich history entries with post metadata.

## Key Features
- Record a post view (de-duplicate recent views)
- Return a user's view history (paginated)
- Search a user's history by keyword and date
- Health endpoints for readiness/liveness checks

## Endpoints

- `GET /health` — service health (at service root; no `/history/health`)
- `POST /history/` — record a view
  - Body: `{ "postId": "<postId>" }` (recommended to include `userId` or set `x-user-id` header)
  - Returns 201 for a newly recorded view or 200 when an existing recent view is updated.
- `GET /users/:userId/history` — get the specified user's history (paginated)
  - Query: `page` (default 1), `limit` (default 20)
  - Requires `x-user-id` header to match `:userId` for authorization.
- `GET /users/:userId/history/search` — search a user's history (bonus)
  - Query: `keyword` (search title/content), `date` (YYYY-MM-DD), `tzOffset` (optional, minutes for date range)
  - Requires `x-user-id` header to match `:userId`.

> Note: The Gateway exposes these under `/api/history` and `/api/users/:id/history` (and `/api/users/:id/history/search`).

## Data Model (MongoDB)

- Collection: `History`
- Schema fields:
  - `userId` (Number)
  - `postId` (String)
  - `viewDate` (Date)

Indexes:
- `{ userId: 1, viewDate: -1 }` for fast per-user queries
- `{ userId: 1, postId: 1 }` for duplicate detection

Responses return history objects with `historyId` (mapped from `_id`) and `post` summary when available.

## Environment Variables

- `MONGODB_URI` — MongoDB connection string (required; e.g. `mongodb://localhost:27017/history_db`)
- `PORT` — service port (default `5003`)
- `POST_SERVICE_URL` — URL of Post Service (default `http://localhost:5002`)
- `LOG_LEVEL` — log level (optional)
- `NODE_ENV` — `production` or `development`

## Installation & Run

1. Install dependencies:

```bash
cd history-service
npm install
```

2. Start (development):

```bash
npm run dev
```

3. Start (production):

```bash
npm start
```

## Usage Examples

Record a view (with header-based user injection):

```bash
curl -X POST http://localhost:5003/history \
  -H "Content-Type: application/json" \
  -H "x-user-id: 123" \
  -d '{"postId":"605c..."}'
```

Get a user's history:

```bash
curl "http://localhost:5003/users/123/history?page=1&limit=20" \
  -H "x-user-id: 123"
```

Search a user's history:

```bash
curl "http://localhost:5003/users/123/history/search?keyword=react&date=2026-01-24" \
  -H "x-user-id: 123"
```

## Compatibility Notes & Migration Tips

- Authentication: This service relies on the `x-user-id` request header for authorization checks. In a production setup, have the Gateway extract the user id from JWT and inject `x-user-id` before proxying requests to this service.
- Post service integration: The service calls `GET ${POST_SERVICE_URL}/posts/:id` to fetch post metadata. Ensure the Post Service response includes `title`, `content`, `status`, and either `_id` or `postId`.
- Schema decisions: This service uses `userId` as `Number` and `postId` as `String`. If your existing data uses different types (e.g. UUIDs or string userIds), write migration scripts or normalize at the gateway.
- Performance: For large histories, prefer a Post Service batch endpoint (`/posts?ids=...`) to avoid N+1 fetches when enriching history entries.

## Logging & Error Handling

- Uses `winston` for structured logs (writes to `logs/` by default). In containerized environments prefer stdout/stderr or mount a log volume.
- Global error handler provides readable errors with special handling for invalid ObjectId casts.

## Tests / Smoke Checks

- Health: `GET /health` and `GET /history/health`
- Basic flow to smoke test: record a view, fetch the user's history, and perform a keyword search.

## Contact

If you need help adapting the service for different id types, adding JWT parsing, or implementing Post Service batching, open an issue or contact the maintainer.