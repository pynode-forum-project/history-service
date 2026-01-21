# History Service

A microservice for tracking user view history of forum posts. Manages post view events, maintaining view counts, timestamps, and enriching history with post data.

## Overview

The History Service is responsible for:
- Recording when users view posts
- Tracking view counts and timestamps
- Retrieving user's view history with pagination
- Deleting specific history entries
- Clearing entire view history
- Verifying posts exist and are published
- Enriching history data with post details

## Technology Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB with Mongoose ODM
- **Authentication:** JWT (JSON Web Tokens)
- **Port:** 5003

## Project Structure

```
history-service/
├── src/
│   ├── config/
│   │   └── database.js              # MongoDB connection setup
│   ├── middleware/
│   │   ├── auth.middleware.js       # JWT token validation
│   │   └── error.middleware.js      # Global error handling
│   ├── models/
│   │   └── History.js               # History schema and model
│   ├── controllers/
│   │   └── history.controller.js    # Request handlers
│   ├── routes/
│   │   └── history.routes.js        # API route definitions
│   └── services/
│       └── post.service.js          # Post service integration
├── server.js                         # Express app setup
├── package.json                      # Dependencies
├── .env.example                      # Environment template
└── README.md                         # This file
```

## Installation

### Prerequisites
- Node.js v16+
- MongoDB running locally or remote connection string
- JWT_SECRET for token validation
- Post-Reply Service running on port 5002

### Setup

1. **Clone and install dependencies:**
```bash
cd history-service
npm install
```

2. **Configure environment variables:**
```bash
cp .env.example .env
```

Edit `.env` with your settings:
```
PORT=5003
MONGODB_URI=mongodb://localhost:27017/forum_history
JWT_SECRET=your-secret-key-here
NODE_ENV=development
POST_SERVICE_URL=http://post-reply-service:5002
```

3. **Start the service:**
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## API Endpoints

All endpoints require JWT authentication (Bearer token in Authorization header).

### History Management

#### Record Post View
```
POST /
Content-Type: application/json
```

**Request Body:**
```json
{
  "postId": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "userId": "user-123",
    "postId": "550e8400-e29b-41d4-a716-446655440000",
    "firstViewedAt": "2026-01-15T10:30:00Z",
    "lastViewedAt": "2026-01-21T12:00:00Z",
    "viewCount": 5
  },
  "timestamp": "2026-01-21T12:00:00Z"
}
```

#### Get View History
```
GET /
```

**Query Parameters:**
- `page` (default: 1) - Page number
- `limit` (default: 10) - Items per page

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "history": [
      {
        "userId": "user-123",
        "postId": "550e8400-e29b-41d4-a716-446655440000",
        "firstViewedAt": "2026-01-10T10:30:00Z",
        "lastViewedAt": "2026-01-21T12:00:00Z",
        "viewCount": 5,
        "post": {
          "postId": "550e8400-e29b-41d4-a716-446655440000",
          "userId": "user-456",
          "title": "Amazing Post Title",
          "content": "Post content preview...",
          "images": ["https://s3.example.com/image.jpg"],
          "status": "published",
          "dateCreated": "2026-01-10T09:00:00Z",
          "dateModified": "2026-01-15T14:20:00Z"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 24,
      "totalPages": 3,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  },
  "timestamp": "2026-01-21T12:00:00Z"
}
```

#### Delete Specific History Entry
```
DELETE /:postId
```

**URL Parameters:**
- `postId` (string, required) - The post ID to remove from history

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "message": "History entry deleted",
    "postId": "550e8400-e29b-41d4-a716-446655440000"
  },
  "timestamp": "2026-01-21T12:00:00Z"
}
```

#### Clear All History
```
DELETE /
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "message": "All history cleared",
    "deletedCount": 24
  },
  "timestamp": "2026-01-21T12:00:00Z"
}
```

#### Health Check
```
GET /health
```

No authentication required. Returns service status.

## Database Schema

### History Model

```javascript
{
  userId: String (indexed),
  postId: String (required),
  firstViewedAt: Date (immutable),
  lastViewedAt: Date (indexed),
  viewCount: Number (min: 1),
  
  // Unique constraint on (userId, postId)
}
```

### Indexes
- `{ userId: 1, lastViewedAt: -1 }` - Optimizes view history queries
- `{ userId: 1, postId: 1 }` - Unique index to prevent duplicates
- `{ lastViewedAt: -1 }` - Optimizes sorting by recent views

## Features

### 1. View Tracking
- Records first view and last view timestamps
- Increments view count on subsequent views
- Prevents duplicate entries with upsert operation
- Atomic operations ensure data consistency

### 2. Post Validation
- Verifies post exists before recording view
- Checks post is published before recording
- Graceful degradation if post service unavailable
- 5-second timeout for post service calls

### 3. History Retrieval
- Returns history sorted by most recent first
- Includes full post details with each history entry
- Skips posts that are no longer accessible
- Supports pagination for large history lists

### 4. Cleanup Operations
- Delete specific history entries
- Clear entire user history with single operation
- Returns count of deleted items

## Error Handling

All errors follow a consistent format:

```json
{
  "success": false,
  "error": {
    "message": "Error description",
    "statusCode": 400,
    "timestamp": "2026-01-21T12:00:00Z"
  }
}
```

### Common Status Codes
- `200` - Success
- `201` - Created
- `400` - Validation error (missing postId)
- `401` - Unauthorized (invalid/missing token)
- `404` - Not found (post doesn't exist or history entry not found)
- `503` - Service unavailable (post service down)
- `500` - Server error

## Performance Considerations

### Database Indexes
The service uses compound indexes for efficient queries:
- User history retrieval: `{ userId: 1, lastViewedAt: -1 }`
- Upsert operations: `{ userId: 1, postId: 1 }` (unique)

### Upsert Pattern
- Creates new record if (userId, postId) doesn't exist
- Increments viewCount if entry exists
- Updates lastViewedAt on every view
- Prevents race conditions with atomic operation

### Pagination
- Default limit: 10 items
- Recommended limit: 5-20 items
- Always use pagination to avoid large result sets

### Lean Queries
- Uses `.lean()` for read-only operations
- Faster query execution, lower memory usage
- Applied to get history operations

## Integration Points

### Authentication (JWT)
- Validates tokens from auth service
- Extracts userId from token claims
- Required for all endpoints except health check

### Post Service Integration
- Verifies post exists: `GET /posts/:postId`
- Checks post is published
- Timeout: 5 seconds
- Graceful degradation on failure
- Enriches history with full post data

## Deployment

### Docker
```bash
docker build -t history-service .
docker run -p 5003:5003 --env-file .env history-service
```

### Environment Variables
- `PORT` - Service port (default: 5003)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT validation
- `NODE_ENV` - Environment (development/production)
- `POST_SERVICE_URL` - Post-Reply Service URL (default: http://post-reply-service:5002)

## Testing

Run tests:
```bash
npm test
```

Test coverage:
```bash
npm run test:coverage
```

## Debugging

Enable debug logging:
```bash
DEBUG=history-service:* npm start
```

Check MongoDB connection:
```bash
npm start
# Look for "MongoDB connected" message
```

## Troubleshooting

### "postId is required" Error
- Ensure request body includes `postId` field
- postId must be a non-empty string
- Check it's a valid UUID format

### "Post not found or not published" Error
- Post doesn't exist in post-reply service
- Post is not published (might be draft)
- User may not have permission to view
- Post service might be unreachable

### "History entry not found" Error
- Trying to delete entry that doesn't exist
- Check user has access to this history entry
- postId parameter might be incorrect

### Post service unavailable
- History service continues to work
- View tracking fails with 503 error
- Recommend retrying view recording
- Check post-reply service is running

## API Usage Examples

### Frontend Integration

```javascript
// Record a post view
const response = await fetch('/api/history', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ postId: 'post-uuid-here' })
});

// Get user's view history
const response = await fetch('/api/history?page=1&limit=10', {
  method: 'GET',
  headers: { 'Authorization': `Bearer ${token}` }
});

// Get specific page of history
const response = await fetch('/api/history?page=2&limit=10', {
  method: 'GET',
  headers: { 'Authorization': `Bearer ${token}` }
});

// Remove specific history entry
const response = await fetch('/api/history/post-uuid-here', {
  method: 'DELETE',
  headers: { 'Authorization': `Bearer ${token}` }
});

// Clear all history
const response = await fetch('/api/history', {
  method: 'DELETE',
  headers: { 'Authorization': `Bearer ${token}` }
});
```

### Graceful View Tracking

```javascript
// Record view when user opens post (don't block on failure)
async function recordView(postId, token) {
  try {
    const response = await fetch('/api/history', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ postId }),
      timeout: 2000 // Don't wait too long
    });

    if (!response.ok) {
      console.warn('Failed to record view:', response.status);
    }
  } catch (error) {
    console.warn('History tracking failed:', error.message);
    // Continue - history tracking is not critical
  }
}
```

## Data Flow

### Recording a View
1. User opens post detail page
2. Frontend calls `POST /history` with postId
3. Service validates token and extracts userId
4. Service calls post-reply service to verify post exists and is published
5. If valid, upsert operation:
   - Creates new History document if (userId, postId) doesn't exist
   - Increments viewCount if exists
   - Updates lastViewedAt to current time
6. Returns history record with timestamps and count

### Retrieving History
1. Frontend calls `GET /history?page=1&limit=10`
2. Service validates token
3. Queries History collection for user's entries sorted by lastViewedAt DESC
4. For each entry, fetches full post details from post-reply service
5. Returns paginated results with post data included
6. Skips entries where post is no longer accessible

## Future Enhancements

- [ ] Search history by keyword
- [ ] Filter history by date range
- [ ] Archive old history (cleanup)
- [ ] History statistics (total views, most viewed posts)
- [ ] Export view history
- [ ] Bulk delete operations
- [ ] Retention policy (auto-delete old entries)
- [ ] View analytics (view trends, peak viewing times)

## Support

For issues or questions:
1. Check the API documentation: `/frontend/src/docs/auth-api-contract.md`
2. Review error messages and status codes
3. Verify MongoDB connection string
4. Check post-reply service is running
5. Verify JWT_SECRET matches other services
6. Check service logs: `npm start` and look for error output

## License

Private project - Do not distribute
