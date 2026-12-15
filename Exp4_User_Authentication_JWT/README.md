# Experiment 4: User Authentication with JWT

## Aim
To implement secure user authentication using JSON Web Tokens (JWT) with password hashing and role-based access.

## Flow
1. User submits email, password and role (student/admin) from the React login form.
2. Server finds the user, compares the password using **bcrypt**.
3. On success the server signs a JWT (`id`, `role`, expires in 8 hours) and returns it.
4. React stores the token in `localStorage` and sends `Authorization: Bearer <token>` with every request.
5. The `auth(role)` middleware verifies the token and checks the role. Failures return 401 (not signed in) or 403 (not allowed).

## Code from the project

### Password hashing (server/seed.js)
```js
  const h = (p) => bcrypt.hashSync(p, 10);
```

### Login route: bcrypt compare + JWT sign (server/server.js)
```js
app.post("/api/auth/login", async (req, res) => {
  const { email, password, role } = req.body;
  const u = await User.findOne({ email: (email || "").toLowerCase(), role });
  if (!u || !(await bcrypt.compare(password || "", u.password))) return res.status(401).json({ error: "Incorrect email or password for this login type" });
  res.json({ token: jwt.sign({ id: u._id, role: u.role }, SECRET, { expiresIn: "8h" }), user: { name: u.name, role: u.role } });
});
```

### Auth middleware: verify token + role check (server/server.js)
```js
const auth = (role) => (req, res, next) => {
  try {
    const u = jwt.verify((req.headers.authorization || "").replace("Bearer ", ""), SECRET);
    if (role && u.role !== role) return res.status(403).json({ error: "Not allowed" });
    req.user = u; next();
  } catch { res.status(401).json({ error: "Please sign in" }); }
};
```

### Protected routes (examples)
```js
app.get("/api/complaints", auth(), ...)            // any logged-in user
app.post("/api/complaints", auth("student"), ...)  // students only
app.patch("/api/complaints/:id", auth("admin"), ...) // admins only
```

### Sending the token from React (client/src/api.js)
```js
export const api = async (path, method = "GET", body) => {
  const r = await fetch("/api" + path, { method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + (localStorage.getItem("token") || "") }, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Something went wrong");
  return d;
};
```

### Storing token on login / clearing on logout (client/src/App.jsx)
```js
    try { const d = await api("/auth/login", "POST", { email, password: pw, role }); localStorage.setItem("token", d.token); localStorage.setItem("user", JSON.stringify(d.user)); onLogin(d.user); }
  const logout = () => { localStorage.clear(); setUser(null); setView(null); };
```
If the server replies "Please sign in" (expired/invalid token), `load()` in `App` calls `logout()` automatically.

## Procedure
```
cd server && npm install && cp .env.example .env && npm run seed && npm run dev
cd client && npm install && npm run dev
```
Test: login as student, then try an admin-only action (PATCH complaint) and observe `403 Not allowed`. Remove the token and observe `401 Please sign in`.

## Security notes
- Set a long random `JWT_SECRET` in `.env` (the fallback `dev-secret` is for development only).
- Passwords are never stored in plain text (bcrypt, 10 salt rounds).
- Anonymity: the API never returns the complaint owner, so admins cannot see who filed it.

## Result
Token-based login with hashed passwords and role-based route protection works for Student and Admin users.
