require("dotenv").config();
const http = require("http");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const { User, Category, Complaint } = require("./models");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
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
  date: c.createdAt,
});

io.on("connection", (socket) => {
  io.emit("clients:count", io.engine.clientsCount);
  socket.on("notice:send", (payload) => {
    io.emit("notice:new", {
      id: Date.now(),
      text: payload.text,
      sender: payload.sender || "Admin",
      time: new Date().toLocaleTimeString(),
    });
  });
  socket.on("disconnect", () => {
    io.emit("clients:count", io.engine.clientsCount);
  });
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
  res.json((await Complaint.find(q).sort("-createdAt")).map(pub));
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
  const data = pub(c);
  io.emit("complaint:created", data);
  res.status(201).json(data);
});

app.patch("/api/complaints/:id", auth("admin"), async (req, res) => {
  const { status, department } = req.body;
  const set = {};
  if (status) set.status = status;
  if (department) set.department = department;
  const c = await Complaint.findOneAndUpdate({ cid: req.params.id }, set, { new: true, runValidators: true });
  if (!c) return res.status(404).json({ error: "Complaint not found" });
  const data = pub(c);
  io.emit("complaint:updated", data);
  res.json(data);
});

app.get("/api/categories", auth(), async (_, res) => {
  res.json(await Category.find().sort("name"));
});

mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/campus_complaints")
  .then(() => {
    const port = process.env.PORT || 5000;
    server.listen(port, () => console.log("WebSocket API running on port " + port));
  })
  .catch((e) => {
    console.error("MongoDB connection failed:", e.message);
    process.exit(1);
  });
