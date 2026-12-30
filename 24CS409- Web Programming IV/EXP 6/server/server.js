require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User, Category, Complaint } = require("./models");

const app = express();
const SECRET = process.env.JWT_SECRET || "dev-secret";

app.use(cors());
app.use(express.json());

const auth = (role) => (req, res, next) => {
  try {
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    const u = jwt.verify(token, SECRET);
    if (role && u.role !== role) return res.status(403).json({ error: "Not allowed" });
    req.user = u;
    next();
  } catch {
    res.status(401).json({ error: "Please sign in" });
  }
};

const pub = (c) => ({
  id: c.cid,
  title: c.title,
  description: c.description,
  category: c.category,
  department: c.department,
  status: c.status,
  rating: c.rating,
  comment: c.comment,
  date: c.createdAt,
});

app.get("/api/health", (_, res) => {
  res.json({ ok: true, service: "Campus Voice API", dbConnected: mongoose.connection.readyState === 1 });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password, role } = req.body;
  const u = await User.findOne({ email: (email || "").toLowerCase(), role });
  if (!u || !(await bcrypt.compare(password || "", u.password))) {
    return res.status(401).json({ error: "Incorrect email or password for this login type" });
  }
  const token = jwt.sign({ id: u._id, role: u.role }, SECRET, { expiresIn: "8h" });
  res.json({ token, user: { name: u.name, role: u.role } });
});

app.get("/api/complaints", auth(), async (req, res) => {
  const q = req.user.role === "student" ? { owner: req.user.id } : {};
  const list = await Complaint.find(q).sort("-createdAt");
  res.json(list.map(pub));
});

app.post("/api/complaints", auth("student"), async (req, res) => {
  const { title, category, description } = req.body;
  if (!title || !category || !description) {
    return res.status(400).json({ error: "Title, category and details are required" });
  }
  const cat = await Category.findOne({ name: category });
  const n = await Complaint.countDocuments();
  const c = await Complaint.create({
    cid: "CMP-" + (1001 + n),
    title,
    description,
    category,
    department: cat ? cat.department : "Student Welfare",
    owner: req.user.id,
  });
  res.status(201).json(pub(c));
});

app.patch("/api/complaints/:id", auth("admin"), async (req, res) => {
  const { status, department } = req.body;
  const set = {};
  if (status) set.status = status;
  if (department) set.department = department;
  const c = await Complaint.findOneAndUpdate({ cid: req.params.id }, set, { new: true, runValidators: true });
  c ? res.json(pub(c)) : res.status(404).json({ error: "Complaint not found" });
});

app.delete("/api/complaints/:id", auth("student"), async (req, res) => {
  const c = await Complaint.findOneAndDelete({ cid: req.params.id, owner: req.user.id, status: "Pending" });
  c ? res.json({ deleted: c.cid }) : res.status(404).json({ error: "Only pending complaints can be withdrawn" });
});

app.post("/api/complaints/:id/feedback", auth("student"), async (req, res) => {
  const c = await Complaint.findOne({ cid: req.params.id, owner: req.user.id, status: "Resolved" });
  if (!c) return res.status(404).json({ error: "Only your resolved complaints can be rated" });
  c.rating = Math.min(5, Math.max(1, +req.body.rating || 1));
  c.comment = req.body.comment || "";
  await c.save();
  res.json(pub(c));
});

app.get("/api/categories", auth(), async (_, res) => {
  res.json(await Category.find().sort("name"));
});

app.post("/api/categories", auth("admin"), async (req, res) => {
  if (!req.body.name) return res.status(400).json({ error: "Category name is required" });
  try {
    const cat = await Category.create({
      name: req.body.name.trim(),
      department: req.body.department || "Student Welfare",
    });
    res.status(201).json(cat);
  } catch {
    res.status(400).json({ error: "That category already exists" });
  }
});

mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/campus_complaints")
  .then(() => {
    const port = process.env.PORT || 5000;
    app.listen(port, () => console.log("API running on port " + port));
  })
  .catch((e) => {
    console.error("MongoDB connection failed:", e.message);
    process.exit(1);
  });
