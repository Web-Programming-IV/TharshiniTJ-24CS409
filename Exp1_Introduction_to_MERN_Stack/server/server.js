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
// Anonymous: the owner id is never sent to the client, so admins cannot see who filed a complaint.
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
