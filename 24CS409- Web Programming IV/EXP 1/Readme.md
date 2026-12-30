# EXPERIMENT 01

## Title

Introduction to MERN Stack (Campus Voice Complaint Portal Setup)

## Aim

To understand the MERN stack architecture (`MongoDB`, `Express.js`, `React.js`, `Node.js`) and build the login page and landing page of the Campus Voice complaint portal using a React (Vite) frontend, an Express.js REST backend, and a MongoDB database.

## Algorithm

1. Start the MongoDB server locally on `mongodb://127.0.0.1:27017`.
2. Design Mongoose schemas for `User` and `Complaint` in `server/models.js`.
3. Create the Express server in `server/server.js` with the `POST /api/auth/login` and `GET /api/complaints` endpoints.
4. Seed sample users and complaints into MongoDB using `server/seed.js`.
5. Configure the React + Vite frontend in `client/vite.config.js` to proxy `/api` requests to `http://localhost:5000`.
6. Build the login page and landing page in `client/src/App.jsx`, using `client/src/api.js` to call the backend.
7. Run the backend (port `5000`) and frontend (port `5173`) and verify login and the landing page in the browser.

## Software Required

MongoDB / Node.js / Express.js / React

## Program

### `server/models.js`

```js
const m = require("mongoose");
const User = m.model("User", new m.Schema({ name: String, email: { type: String, unique: true, lowercase: true }, password: String, role: { type: String, enum: ["student", "admin"] } }));
const Complaint = m.model("Complaint", new m.Schema({
  cid: { type: String, unique: true }, title: String, description: String, category: String, department: String,
  status: { type: String, enum: ["Pending", "Progress", "Resolved", "Rejected"], default: "Pending" },
  owner: { type: m.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true }));
module.exports = { User, Complaint };
```

### `server/seed.js`

```js
require("dotenv").config();
const mongoose = require("mongoose"), bcrypt = require("bcryptjs");
const { User, Complaint } = require("./models");
(async () => {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/campus_complaints");
  await Promise.all([User.deleteMany(), Complaint.deleteMany()]);
  const h = (p) => bcrypt.hashSync(p, 10);
  const [s1, s2] = await User.create([
    { name: "Student", email: "student@campus.edu", password: h("student123"), role: "student" },
    { name: "Other Student", email: "student2@campus.edu", password: h("student123"), role: "student" },
    { name: "Admin", email: "admin@campus.edu", password: h("admin123"), role: "admin" },
  ]);
  const d = [["Water leakage in Block B corridor", "Hostel", "Pending", s1], ["Wi-Fi drops in the central library", "Library", "Progress", s1],
    ["Unfair internal marks deduction", "Academics", "Pending", s2], ["Late bus on route 4 every morning", "Transport", "Resolved", s1],
    ["Stale food served in the canteen", "Canteen", "Progress", s2], ["Broken lights near the sports ground", "Infrastructure", "Resolved", s1]];
  for (const [i, [title, category, status, o]] of d.entries())
    await Complaint.create({ cid: "CMP-" + (1001 + i), title, description: "Sample complaint.", category, status, owner: o._id });
  console.log("Seeded. Admin: admin@campus.edu / admin123 | Student: student@campus.edu / student123");
  process.exit(0);
})();
```

### `server/server.js`

```js
require("dotenv").config();
const express = require("express"), mongoose = require("mongoose"), cors = require("cors"), bcrypt = require("bcryptjs"), jwt = require("jsonwebtoken");
const { User, Complaint } = require("./models");
const app = express(), SECRET = process.env.JWT_SECRET || "dev-secret";
app.use(cors(), express.json());

const auth = () => (req, res, next) => {
  try {
    const u = jwt.verify((req.headers.authorization || "").replace("Bearer ", ""), SECRET);
    req.user = u; next();
  } catch { res.status(401).json({ error: "Please sign in" }); }
};
// The owner id is never sent to the client.
const pub = (c) => ({ id: c.cid, title: c.title, status: c.status });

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

mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/campus_complaints")
  .then(() => app.listen(process.env.PORT || 5000, () => console.log("API running on port " + (process.env.PORT || 5000))))
  .catch((e) => { console.error("MongoDB connection failed:", e.message); process.exit(1); });
```

### `client/vite.config.js`

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({ plugins: [react()], server: { port: 5173, proxy: { "/api": "http://localhost:5000" } } });
```

### `client/src/api.js`

```js
export const api = async (path, method = "GET", body) => {
  const r = await fetch("/api" + path, { method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + (localStorage.getItem("token") || "") }, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Something went wrong");
  return d;
};
```

### `client/src/App.jsx`

```jsx
import { useEffect, useState } from "react";
import { api } from "./api";

const SL = { Pending: "Pending", Progress: "In progress", Resolved: "Resolved", Rejected: "Rejected" };
const count = (l, k, v) => l.filter((x) => x[k] === v).length;
const Tag = ({ s }) => <span className={"tag " + s}>{SL[s]}</span>;
const Head = ({ t, s }) => (<><h1>{t}</h1><p className="sub">{s}</p></>);
const Table = ({ cols, children }) => (<div className="wrap"><table><thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{children}</tbody></table></div>);
const Stats = ({ l }) => (<div className="grid g4">{l.map(([b, s, c]) => <div key={s} className={"card stat " + (c || "")}><b>{b}</b><span>{s}</span></div>)}</div>);

function Login({ onLogin }) {
  const [role, setRole] = useState("student"), [email, setEmail] = useState(""), [pw, setPw] = useState(""), [err, setErr] = useState("");
  const demo = role === "student" ? ["student@campus.edu", "student123"] : ["admin@campus.edu", "admin123"];
  const submit = async (e) => {
    e.preventDefault();
    if (!email || !pw) return setErr("Enter your email and password.");
    try { const d = await api("/auth/login", "POST", { email, password: pw, role }); localStorage.setItem("token", d.token); localStorage.setItem("user", JSON.stringify(d.user)); onLogin(d.user); }
    catch (x) { setErr(x.message); }
  };
  return (
    <div id="login">
      <div className="lh"><div className="brand" style={{ padding: "0 0 28px" }}>Campus Voice</div><h2>Raise it. Track it. Get it resolved.</h2><p>Students can file complaints anonymously. Administrators assign, update and report on them.</p></div>
      <div className="lf"><form onSubmit={submit} noValidate>
        <h1>Sign in</h1><p className="sub">Choose how you are signing in.</p>
        <div className="tabs">{["student", "admin"].map((r) => <button type="button" key={r} className={role === r ? "on" : ""} onClick={() => { setRole(r); setErr(""); }}>{r === "student" ? "Student login" : "Admin login"}</button>)}</div>
        <label htmlFor="e">{role === "student" ? "Student" : "Admin"} email</label><input id="e" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={demo[0]} autoComplete="username" />
        <label htmlFor="p">Password</label><input id="p" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
        <div className="err" role="alert">{err}</div>
        <button className="btn" style={{ width: "100%", marginTop: 4 }}>Sign in</button>
        <p className="mu" style={{ fontSize: 13 }}>Demo accounts come from the seed script. <button type="button" className="btn o" style={{ padding: "3px 10px", fontSize: 13 }} onClick={() => { setEmail(demo[0]); setPw(demo[1]); setErr(""); }}>Fill demo credentials</button></p>
      </form></div>
    </div>
  );
}

const Home = ({ cs }) => (<><Head t="Welcome back" s="Your complaints are anonymous to everyone else." />
  <Stats l={[[cs.length, "My complaints"], [cs.filter((x) => ["Pending", "Progress"].includes(x.status)).length, "Open", "g"], [count(cs, "status", "Resolved"), "Resolved", "r"]]} />
  <div className="card" style={{ marginTop: 16 }}><h2>Recent activity</h2><Table cols={["ID", "Complaint", "Status"]}>{cs.slice(0, 3).map((x) => <tr key={x.id}><td>{x.id}</td><td>{x.title}</td><td><Tag s={x.status} /></td></tr>)}</Table></div></>);

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "null"));
  const [cs, setCs] = useState([]);
  const logout = () => { localStorage.clear(); setUser(null); };
  const load = async () => { try { setCs(await api("/complaints")); } catch (e) { if (e.message === "Please sign in") logout(); } };
  useEffect(() => { if (user) load(); }, [user]);
  if (!user) return <Login onLogin={setUser} />;
  return (<>
    <aside>
      <div className="brand">Campus Voice<small>Complaint portal</small></div>
      <div className="who">Signed in as {user.role === "admin" ? "Admin" : "Student"}</div>
      <nav aria-label="Main"><button className="on">🏠 Home</button></nav>
      <button className="logout" onClick={logout}>🚪 Logout</button>
    </aside>
    <main><Home cs={cs} /></main>
  </>);
}
```

## Output

![Figure 1.1: Campus Voice Login Screen](./Output/01_login_screen.png)

![Figure 1.2: Student Dashboard](./Output/02_student_dashboard.png)

![Figure 1.3: Admin Dashboard](./Output/03_admin_dashboard.png)

## Result

The login page and landing page of the Campus Voice MERN application were successfully executed, with the React frontend (port `5173`) fetching data from MongoDB through the Express.js API (port `5000`).
