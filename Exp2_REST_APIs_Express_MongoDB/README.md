# Experiment 2: Building REST APIs with Express.js & MongoDB

## Aim
To build a REST API using Express.js with MongoDB (Mongoose) for storing and managing data.

## Files
- `server/models.js`: Mongoose schemas (User, Category, Complaint)
- `server/server.js`: Express app, middleware, routes, MongoDB connection
- `server/seed.js`: inserts demo users, categories and complaints
- `server/.env.example`: PORT, MONGO_URI, JWT_SECRET

## Mongoose models
- **User**: name, email (unique, lowercase), password (bcrypt hash), role (`student` | `admin`)
- **Category**: name (unique), department
- **Complaint**: cid, title, description, category, department, status (`Pending|Progress|Resolved|Rejected`), owner (ref User), rating, comment, timestamps

## REST endpoints
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | /api/auth/login | Public | Login, returns JWT |
| GET | /api/complaints | Any logged-in user | List complaints (students see only their own) |
| POST | /api/complaints | Student | Create complaint (201) |
| PATCH | /api/complaints/:id | Admin | Update status / department |
| POST | /api/complaints/:id/feedback | Student | Rate a resolved complaint |
| GET | /api/categories | Any logged-in user | List categories |
| POST | /api/categories | Admin | Create category (201) |

## Key concepts used
- `express.json()` to parse JSON bodies, `cors()` for cross-origin requests
- CRUD with Mongoose: `find`, `create`, `findOneAndUpdate`, `countDocuments`
- HTTP status codes: 200, 201, 400, 401, 403, 404
- `mongoose.connect()` then `app.listen()`; connection failure exits the process

## Procedure
```
cd server
npm install
cp .env.example .env
npm run seed
npm run dev        # API on http://localhost:5000
```

## Testing with curl (replace TOKEN with the token from login)
```
curl -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"student@campus.edu","password":"student123","role":"student"}'

curl http://localhost:5000/api/complaints -H "Authorization: Bearer TOKEN"

curl -X POST http://localhost:5000/api/complaints -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"title":"Broken fan","category":"Hostel","description":"Fan in room 12 not working"}'
```
(Postman can be used the same way.)

## Result
A working REST API with authentication, role-based routes and MongoDB persistence.
