# EXPERIMENT 04

## Title

User Authentication with JWT

## Aim

To implement user authentication using JSON Web Tokens (`JWT`), `bcryptjs` password hashing, and role-based protected routes across the Express backend and React frontend.

## Algorithm

1. Store hashed user passwords in MongoDB using `bcrypt.hashSync(password, 10)` inside `server/seed.js`.
2. In `server/server.js`, implement `POST /api/auth/login` to verify email, role, and password with `bcrypt.compare()`, then sign an 8-hour JWT containing `id` and `role`.
3. Implement the `auth(role)` middleware in `server/server.js` using `jwt.verify()` to return HTTP `401` (`Please sign in`) on missing/invalid tokens and HTTP `403` (`Not allowed`) on role mismatches.
4. Attach `auth()`, `auth("student")`, and `auth("admin")` to complaint and category routes.
5. In `client/src/App.jsx`, save the JWT and user details to `localStorage` on login and clear `localStorage` on logout or expired sessions.
6. In `client/src/api.js`, automatically attach `Authorization: Bearer <token>` to every outgoing request.

## Software Required

MongoDB / Node.js / Express.js / React

## Program

### `server/server.js` (JWT Login & `auth(role)` Protected Routes)

```js
const auth = (role) => (req, res, next) => {
  try {
    const u = jwt.verify((req.headers.authorization || "").replace("Bearer ", ""), SECRET);
    if (role && u.role !== role) return res.status(403).json({ error: "Not allowed" });
    req.user = u; next();
  } catch { res.status(401).json({ error: "Please sign in" }); }
};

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
app.post("/api/complaints", auth("student"), async (req, res) => { /* ... */ });
app.patch("/api/complaints/:id", auth("admin"), async (req, res) => { /* ... */ });
```

### `client/src/api.js` (Bearer Token Injection)

```js
export const api = async (path, method = "GET", body) => {
  const r = await fetch("/api" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + (localStorage.getItem("token") || ""),
    },
    body: body && JSON.stringify(body),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Something went wrong");
  return d;
};
```

### `client/src/App.jsx` (Session Persistence & Logout)

```jsx
const logout = () => { localStorage.clear(); setUser(null); setView(null); };
const load = async () => {
  try { setCs(await api("/complaints")); setCats(await api("/categories")); }
  catch (e) { if (e.message === "Please sign in") logout(); }
};
```

## Output

![Figure 4.1: Student Login Tab Before JWT Token Generation](./Output/01_jwt_student_login.png)

![Figure 4.2: Admin Protected Route (Assign Complaints) After Admin JWT Login](./Output/02_jwt_admin_protected_assign.png)

![Figure 4.3: Live JWT Route Verification (401 No Token, 200 Login, 403 Forbidden Role, 200 Admin)](./Output/03_jwt_protected_routes_verification.png)

## Result

JWT authentication with `bcryptjs` password hashing and role-based access control was successfully implemented and verified for both authorized and unauthorized requests.
