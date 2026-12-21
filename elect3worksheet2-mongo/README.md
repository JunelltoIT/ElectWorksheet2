# Student Management System

This is the existing Express.js Student Management System developed across Worksheets 1–7.

## Features

- MongoDB integration with Mongoose
- Student CRUD operations
- Joi request validation
- JWT authentication
- Helmet and rate limiting
- Node.js response compression
- In-memory caching with cache invalidation
- Pagination for the student list
- Health check endpoint

## Project Structure

- `app.js` - application configuration and server startup
- `config/` - MongoDB connection
- `controllers/` - student request handlers
- `middleware/` - authentication, validation, caching, and error handling
- `models/` - Mongoose Student model
- `routes/` - authentication and student routes
- `views/` - EJS views

## Environment Variables

Create `.env` from `.env.example` and configure:

- `PORT` - local server port; hosting platforms usually provide this
- `MONGO_URI` - MongoDB Atlas connection string
- `JWT_SECRET` - private JWT signing secret
- `JWT_EXPIRES_IN` - token lifetime, normally `1h`
- `NODE_ENV` - use `production` when deployed

Never commit `.env`, credentials, or real student records.

## Run

```text
npm install
npm start
```

For development, run `npm run dev`. Run the automated middleware checks with `npm test`.

## Main API Routes

- `GET /health`
- `POST /auth/demo-token`
- `GET /students`
- `POST /students`
- `GET /students/:id`
- `PUT /students/:id`
- `DELETE /students/:id`
- `GET /books`
- `POST /books`
- `GET /books/:id`
- `PUT /books/:id`
- `DELETE /books/:id`

`/students` routes require a Bearer JWT. Student writes require valid Joi input. Delete operations require an admin role.
Books are stored in MongoDB and use positive numeric IDs. The original three example books are inserted on first startup only when the collection is empty. Book writes validate their fields and return `409` for duplicate IDs; books are rate-limited but do not require a JWT.

## Caching and Compression

The `middleware/studentCache.js` module caches paginated student list responses in memory for 60 seconds. Each page and limit combination has a separate cache key. Create, update, and delete requests clear the cached student list so the next GET request reads MongoDB again.

Node-cache is process-local and is only suitable for the laboratory's single-server demonstration. A production multi-instance deployment should use a shared cache such as Redis.

Compression middleware negotiates gzip or deflate where supported and reduces eligible JSON response sizes. Clients must send an appropriate `Accept-Encoding` header.

## Testing Checklist

| Test Case | Expected | Actual |
| --- | --- | --- |
| Server startup | Server starts without errors | PASS - started on port 3444 |
| MongoDB connection | Database connection succeeds | PASS - `/test-db` returned `connected: true` |
| Health check | `/health` returns HTTP 200 | PASS - HTTP 200 |
| Create student | Valid record is saved | PASS - HTTP 201; temporary test record was deleted |
| Retrieve students | Records are returned | PASS - HTTP 200; temporary record appeared in the list |
| Retrieve one student | Selected record is returned | PASS - HTTP 200 |
| Update student | Selected record is updated | PASS - HTTP 200; updated values were returned |
| Delete student | Selected record is deleted | PASS - HTTP 200; subsequent read returned 404 |
| Invalid student data | HTTP 400 validation response | PASS - HTTP 400 |
| Missing JWT | HTTP 401 response | PASS - HTTP 401 |
| Invalid JWT | HTTP 401 response | PASS - HTTP 401 |
| Valid JWT | Authorized request succeeds | PASS - HTTP 200 |
| Rate limiting | Excessive requests are limited | PASS - HTTP 429 on request 101 in a fresh test process |
| Caching | Repeated reads use cached data | PASS - repeat reads were served from cache |
| Cache invalidation | Write operations refresh list data | PASS - count changed 0 → 1 → 0 across create/delete; update returned fresh values |
| Compression | Eligible responses include compression headers | PASS - `/dashboard` returned `Content-Encoding: gzip` |

## Performance Observation Table

| Test | Attempt 1 | Attempt 2 | Attempt 3 |
| --- | --- | --- | --- |
| GET /students before caching | 454.01 ms | 92.57 ms | 118.83 ms |
| GET /students repeated/cached | 5.61 ms | 6.53 ms | 6.21 ms |
| GET /students after cache invalidation | 60.73 ms | 44.44 ms | 82.07 ms |

Measurements are single-request timings from one local run against the connected Atlas database; results vary with network and database load. The three attempts used separate page-size cache keys (1, 2, and 3).

## Deployment

Before deployment, push the project to GitHub without `.env` or `node_modules`. Configure `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `NODE_ENV=production`; leave `PORT` to the hosting platform. The demo-token route is disabled automatically in production.

The server validates `MONGO_URI` before attempting a connection and reports a clear configuration error for empty or placeholder values. Replace the local placeholder in `.env` with the actual one-line connection string from MongoDB Atlas; do not send or commit that string. The application intentionally waits for MongoDB and model indexes before opening the HTTP listener.

## Worksheet Concepts

- **Persistence and Mongoose:** MongoDB stores student documents beyond process restarts. Mongoose maps documents to the Student schema, enforces model constraints, and provides database operations.
- **Joi and Mongoose validation:** Joi checks and normalizes incoming HTTP bodies before controllers run. Mongoose repeats schema-level checks when writing, protecting data from other write paths too. Unique indexes are enforced by MongoDB and duplicate-key failures return HTTP 409.
- **CRUD and status codes:** Create returns 201; successful reads, updates, and deletes return 200; invalid bodies or IDs return 400; absent records return 404; duplicate unique values return 409; unexpected failures return a generic 500 response.
- **JWT, Helmet, and rate limiting:** Student API requests require a verified Bearer token. Helmet sets security response headers, while the limiter allows at most 100 requests per client per 15 minutes. The demo-token endpoint is for local classroom testing only and is disabled when `NODE_ENV=production`.
- **Scaling:** Vertical scaling adds resources to one server; horizontal scaling runs multiple instances. The current NodeCache and default rate-limit store are per-process, so multi-instance production requires shared stores such as Redis.
- **Health endpoint:** `/health` confirms that the HTTP server is responding; it is not a database health check. `/test-db` reports the current Mongoose connection state.

## Current Local Verification

The ten automated tests cover the health endpoint and Helmet, Joi and Mongoose validation, JWT authorization, admin-role checks, disabling demo-token issuance in production, cache reuse/invalidation, and safe rejection of a placeholder MongoDB URI. An end-to-end check also confirmed Atlas connectivity, student CRUD, role authorization, pagination, cache invalidation, gzip compression, rate limiting, and validation responses. A synthetic test student was created and deleted; the record count returned to zero. No real student data was used.

## Reflection

Performance optimization, caching, and compression help the Student Management API remain responsive by reducing database queries and network transfer size. JWT, Helmet, and rate limiting protect the API while MongoDB and validation preserve data integrity. Environment-based configuration and a health-check endpoint make the application suitable for testing and deployment.
