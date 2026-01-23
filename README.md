# history-service

This service maintains a per-(user,post) history record that tracks the last time a user viewed a particular post.

Summary
- The `History` model keeps a single record per `(userId, postId)` with the most recent `viewDate`.

API contract (frontend-focused)
- Record a view / update last-view timestamp:
	- Method: `POST`
	- Path: `/api/history` (gateway) or `/history` (direct)
	- Body: `{ "userId": "USER_ID", "postId": "POST_ID" }`
	- Success: `200` (updated) or `201` (created)

- List history records:
	- Method: `GET`
	- Path: `/api/history` (gateway) or `/history` (direct)
	- Query params: `userId`, `postId`, `limit`, `offset`
	- Success: `200` returns an array of history records ordered by latest `viewDate`.

Auth / gateway notes
- The gateway proxies `/api/history/*` to the history service. The gateway forwards the `Authorization` header.
- Frontend must include `Authorization: Bearer <token>` when calling `/api/history` through the gateway.

Testing & monitoring
- Integration tests should verify gateway → history proxy forwards the `Authorization` header and that the history endpoints return the expected schema.

Next actions for the team
- Frontend: call `POST /api/history` on page open (include `Authorization`) to update the user's history.
- Backend: if analytics (per-refresh view events) are required later, add an events collection and aggregation pipeline; for the current task we only maintain `History`.
