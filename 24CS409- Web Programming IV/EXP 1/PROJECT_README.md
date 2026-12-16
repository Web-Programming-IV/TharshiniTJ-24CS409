# Campus Voice: Complaint Portal (MERN)

MongoDB + Express + React (Vite) + Node. Student and Admin logins, anonymous complaints, assignment, status tracking, feedback and reports.

## Requirements
- Node.js 18 or newer
- MongoDB running locally (mongodb://127.0.0.1:27017) or a MongoDB Atlas connection string

## Run it
1. Backend (terminal 1)
   cd server
   npm install
   cp .env.example .env        (Windows: copy .env.example .env)
   npm run seed                (creates demo users, categories, complaints)
   npm run dev                 (API on http://localhost:5000)

2. Frontend (terminal 2)
   cd client
   npm install
   npm run dev                 (open http://localhost:5173)

## Demo logins
- Admin:   admin@campus.edu   / admin123
- Student: student@campus.edu / student123

## Notes
- Edit server/.env to use Atlas (MONGO_URI) and set a long random JWT_SECRET.
- Anonymity: the API never returns the complaint owner, so admins cannot see who filed it.
- Production: `npm run build` in client, then serve client/dist behind your API.

## API
POST /api/auth/login | GET, POST /api/complaints | PATCH /api/complaints/:id (admin)
POST /api/complaints/:id/feedback (student) | GET, POST /api/categories
