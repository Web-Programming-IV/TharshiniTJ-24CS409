# EXPERIMENT 02

## Title

Building REST APIs with Express.js & MongoDB

## Aim

To build a RESTful backend API using `Express.js` and `MongoDB` (`Mongoose`) for managing complaints, categories, and user login, and to test the endpoints with appropriate HTTP status codes.

## Algorithm

1. Initialize the Express backend in `server/server.js` with `cors()` and `express.json()` middleware.
2. Define Mongoose schemas (`User`, `Category`, `Complaint`) with schema constraints and timestamps in `server/models.js`.
3. Connect to MongoDB using `mongoose.connect()` and exit the process if connection fails.
4. Implement REST endpoints: `POST /api/auth/login`, `GET /api/complaints`, `POST /api/complaints` (HTTP `201`), `PATCH /api/complaints/:id`, `POST /api/complaints/:id/feedback`, `GET /api/categories`, and `POST /api/categories` (HTTP `201`).
5. Handle invalid requests, missing fields, unauthorized tokens, forbidden roles, and missing records using HTTP status codes `200`, `201`, `400`, `401`, `403`, and `404`.
6. Seed sample records via `server/seed.js` and test the live API endpoints against `http://localhost:5000`.

## Software Required

MongoDB / Node.js / Express.js

## Program

### `server/package.json`

```json
{
  "name": "complaint-server",
  "version": "1.0.0",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "node --watch server.js",
    "seed": "node seed.js"
  },
  "dependencies": {
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "jsonwebtoken": "^9.0.2",
    "mongoose": "^8.5.0"
  }
}
```

### `server/models.js`

```js
const m = require("mongoose");
const User = m.model("User", new m.Schema({ name: String, email: { type: String, unique: true, lowercase: true }, password: String, role: { type: String, enum: ["student", "admin"] } }));
const Category = m.model("Category", new m.Schema({ name: { type: String, unique: true }, department: String }));
const Complaint = m.model("Complaint", new m.Schema({
  cid: { type: String, unique: true }, title: String, description: String, category: String, department: String,
  status: { type: String, enum: ["Pending", "Progress", "Resolved", "Rejected"], default: "Pending" },
  owner: { type: m.Schema.Types.ObjectId, ref: "User" }, rating: Number, comment: String,
}, { timestamps: true }));
module.exports = { User, Category, Complaint };
```

### `server/server.js`

```js
require("dotenv").config();
const express = require("express"), mongoose = require("mongoose"), cors = require("cors"), bcrypt = require("bcryptjs"), jwt = require("jsonwebtoken");
const { User, Complaint, Category } = require("./models");
const app = express(), SECRET = process.env.JWT_SECRET || "dev-secret";
app.use(cors(), express.json());

const auth = (role) => (req, res, next) => {
  try {
    const u = jwt.verify((req.headers.authorization || "").replace("Bearer ", ""), SECRET);
    if (role && u.role !== role) return res.status(403).json({ error: "Not allowed" });
    req.user = u; next();
  } catch { res.status(401).json({ error: "Please sign in" }); }
};
const pub = (c) => ({ id: c.cid, title: c.title, description: c.description, category: c.category, department: c.department, status: c.status, rating: c.rating, comment: c.comment, date: c.createdAt });

app.post("/api/auth/login", async (req, res) => {
  const { email, password, role } = req.body;
  const u = await User.findOne({ email: (email || "").toLowerCase(), role });
  if (!u || !(await bcrypt.compare(password || "", u.password))) return res.status(401).json({ error: "Incorrect email or password for this login type" });
  res.json({ token: jwt.sign({ id: u._id, role: u.role }, SECRET, { expiresIn: "8h" }), user: { name: u.name, role: u.role } });
});
app.get("/api/complaints", auth(), async (req, res) => {
  const q = req.user.role === "student" ? { owner: req.user.id } : {};
  res.json((await Complaint.find(q).sort("-createdAt")).map(pub));
});
app.post("/api/complaints", auth("student"), async (req, res) => {
  const { title, category, description } = req.body;
  if (!title || !category || !description) return res.status(400).json({ error: "Title, category and details are required" });
  const cat = await Category.findOne({ name: category });
  const n = await Complaint.countDocuments();
  const c = await Complaint.create({ cid: "CMP-" + (1001 + n), title, description, category, department: cat ? cat.department : "Student Welfare", owner: req.user.id });
  res.status(201).json(pub(c));
});
app.patch("/api/complaints/:id", auth("admin"), async (req, res) => {
  const { status, department } = req.body, set = {};
  if (status) set.status = status;
  if (department) set.department = department;
  const c = await Complaint.findOneAndUpdate({ cid: req.params.id }, set, { new: true, runValidators: true });
  c ? res.json(pub(c)) : res.status(404).json({ error: "Complaint not found" });
});
app.post("/api/complaints/:id/feedback", auth("student"), async (req, res) => {
  const c = await Complaint.findOne({ cid: req.params.id, owner: req.user.id, status: "Resolved" });
  if (!c) return res.status(404).json({ error: "Only your resolved complaints can be rated" });
  c.rating = Math.min(5, Math.max(1, +req.body.rating || 1)); c.comment = req.body.comment || ""; await c.save();
  res.json(pub(c));
});
app.get("/api/categories", auth(), async (_, res) => res.json(await Category.find().sort("name")));
app.post("/api/categories", auth("admin"), async (req, res) => {
  if (!req.body.name) return res.status(400).json({ error: "Category name is required" });
  try { res.status(201).json(await Category.create({ name: req.body.name.trim(), department: req.body.department || "Student Welfare" })); }
  catch { res.status(400).json({ error: "That category already exists" }); }
});

mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/campus_complaints")
  .then(() => app.listen(process.env.PORT || 5000, () => console.log("API running on port " + (process.env.PORT || 5000))))
  .catch((e) => { console.error("MongoDB connection failed:", e.message); process.exit(1); });
```

## Output

![Figure 2.1: POST /api/auth/login (HTTP 200) and GET /api/complaints (HTTP 200)](./Output/01_rest_api_login_and_get.png)

![Figure 2.2: POST /api/complaints (HTTP 201) and PATCH /api/complaints/:id (HTTP 200)](./Output/02_rest_api_post_and_patch.png)

![Figure 2.3: Unauthenticated GET /api/complaints Returning HTTP 401 Error JSON](./Output/03_rest_api_unauthorized_response.png)

## Result

The Express.js and MongoDB REST API endpoints were successfully implemented, persisted to MongoDB, and verified with accurate HTTP status codes (`200`, `201`, and `401`).
