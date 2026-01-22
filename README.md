# history-service

This service records user views (page visits) and maintains a per-(user,post) history record for last-view timestamp.

Summary of recent work
- Added per-request `View` records to count every page refresh as a view (model: `View`).
- Preserved the existing `History` model which keeps a single record per `(userId, postId)` for the last view date.
- Added a new endpoint to expose view totals: `GET /api/history/views/count?postId=POST_ID` (also available at `/history/views/count`).
- Mounted routes under both `/history` and `/api/history` to be compatible with the gateway proxy.

Why this matters for frontend
- Each page load or refresh should POST a view event to the history service so counts reflect refreshes.
- The frontend should call the posts/history update API with `{ userId, postId }` on page open (or when you consider a view has occurred).

API contract (frontend-focused)
- Record a view (counts refreshes):
	- Method: `POST`
	- Path: `/api/history` (gateway) or `/history` (direct)
	- Body: `{ "userId": "USER_ID", "postId": "POST_ID" }`
	- Success: `200` (updated) or `201` (created)

- Get total views for a post:
	- Method: `GET`
	- Path: `/api/history/views/count?postId=POST_ID` (gateway)
	- Response: `{ "postId": "POST_ID", "views": 123 }`

Auth / gateway notes
- The gateway proxies `/api/history/*` to the history service. The gateway now forwards the `Authorization` header explicitly.
- Frontend must include the same `Authorization: Bearer <token>` header it uses for other API calls when calling `/api/history` through the gateway.

Retention & aggregation (ops guidance)
- Raw `View` records are append-only and can grow quickly. Recommended policy: keep raw `View` records for 30 days and run a daily aggregation job to roll up per-post daily counts into `ViewAggregate` and then purge old `View` rows.
- We can expose aggregated endpoints for analytics (`GET /api/history/views/aggregated?postId=...&from=...&to=...`). This is not yet implemented.

Testing & monitoring
- Integration tests should verify gateway → history proxy forwards the `Authorization` header and that `GET /api/history/views/count` returns the expected schema.
- Add basic ingestion metrics (e.g., Prometheus `history_views_total`) and a `/metrics` endpoint for scraping.

Next actions for the team
- Frontend: call `POST /api/history` on page open (include `Authorization`), and call `GET /api/history/views/count?postId=...` to display view totals.
- Backend/DevOps: add daily aggregation + purge job; add `/metrics` and alerting for ingestion rates..
