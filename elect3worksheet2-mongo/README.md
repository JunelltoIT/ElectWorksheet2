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
- `ENABLE_DEMO_TOKEN` - set to `true` only for local demonstration use

Never commit `.env`, credentials, or real student records.

## Run

```text
npm install
npm start
```

For development, run `npm run dev`.

## Main API Routes

- `GET /health`
- `POST /auth/demo-token`
- `GET /students`
- `POST /students`
- `GET /students/:id`
- `PUT /students/:id`
- `DELETE /students/:id`

`/students` routes require a Bearer JWT. Student writes require valid Joi input. Delete operations require an admin role.

## Caching and Compression

The `middleware/studentCache.js` module caches paginated student list responses in memory for 60 seconds. Each page and limit combination has a separate cache key. Create, update, and delete requests clear the cached student list so the next GET request reads MongoDB again.

Node-cache is process-local and is only suitable for the laboratory's single-server demonstration. A production multi-instance deployment should use a shared cache such as Redis.

Compression middleware negotiates gzip or Brotli where supported and reduces eligible JSON response sizes. Clients must send an appropriate `Accept-Encoding` header.

## Testing Checklist

| Test Case | Expected | Actual |
| --- | --- | --- |
| Server startup | Server starts without errors |  |
| MongoDB connection | Database connection succeeds |  |
| Health check | `/health` returns HTTP 200 |  |
| Create student | Valid record is saved |  |
| Retrieve students | Records are returned |  |
| Retrieve one student | Selected record is returned |  |
| Update student | Selected record is updated |  |
| Delete student | Selected record is deleted |  |
| Invalid student data | HTTP 400 validation response |  |
| Missing JWT | HTTP 401 response |  |
| Invalid JWT | HTTP 401 response |  |
| Valid JWT | Authorized request succeeds |  |
| Rate limiting | Excessive requests are limited |  |
| Caching | Repeated reads use cached data |  |
| Cache invalidation | Write operations refresh list data |  |
| Compression | Eligible responses include compression headers |  |

## Performance Observation Table

| Test | Attempt 1 | Attempt 2 | Attempt 3 |
| --- | --- | --- | --- |
| GET /students before caching | ___ ms | ___ ms | ___ ms |
| GET /students repeated/cached | ___ ms | ___ ms | ___ ms |
| GET /students after cache invalidation | ___ ms | ___ ms | ___ ms |

## Deployment

Before deployment, push the project to GitHub without `.env` or `node_modules`. Configure `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV=production`, and leave `PORT` to the hosting platform. Remove or disable the demo-token route for public use.

## Reflection

Performance optimization, caching, and compression help the Student Management API remain responsive by reducing database queries and network transfer size. JWT, Helmet, and rate limiting protect the API while MongoDB and validation preserve data integrity. Environment-based configuration and a health-check endpoint make the application suitable for testing and deployment.
