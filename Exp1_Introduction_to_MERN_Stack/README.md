# Experiment 1: Introduction to MERN Stack

## Aim
To understand the MERN stack (MongoDB, Express.js, React, Node.js) and set up a working full-stack project.

## Theory
| Letter | Technology | Role in this project (Campus Voice complaint portal) |
|---|---|---|
| M | MongoDB (+ Mongoose) | Stores Users, Categories, Complaints (`server/models.js`) |
| E | Express.js | REST API routes and middleware (`server/server.js`) |
| R | React (Vite) | Single-page UI for Student and Admin (`client/src/App.jsx`) |
| N | Node.js | Runtime that runs the Express server |

## Architecture
```
Browser (React, :5173)  --/api/*-->  Vite proxy  -->  Express (:5000)  -->  MongoDB (:27017)
        ^                                                   |
        +------------------ JSON responses -----------------+
```
The proxy is configured in `client/vite.config.js`:
`server: { port: 5173, proxy: { "/api": "http://localhost:5000" } }`

## Folder structure
```
server/   package.json  server.js  models.js  seed.js  .env.example
client/   package.json  vite.config.js  index.html  src/{main.jsx, App.jsx, api.js, styles.css}
```

## Setup / Procedure
1. Install Node.js 18+ and MongoDB (or use a MongoDB Atlas URI).
2. Backend: `cd server && npm install && cp .env.example .env && npm run seed && npm run dev`
3. Frontend: `cd client && npm install && npm run dev`
4. Open http://localhost:5173 and log in:
   - Admin: admin@campus.edu / admin123
   - Student: student@campus.edu / student123

## Dependencies
- Server: express, mongoose, cors, dotenv, bcryptjs, jsonwebtoken
- Client: react, react-dom, vite, @vitejs/plugin-react

## Result
The MERN application runs with Express on port 5000 and React on port 5173, connected to MongoDB.
