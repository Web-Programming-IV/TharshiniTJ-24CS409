# EXPERIMENT 06

## Title

Connecting Frontend with Backend (Full-Stack Application)

## Aim

To connect a `React` frontend with an `Express.js` and `MongoDB` backend using REST APIs (`GET`, `POST`, `PATCH`, `DELETE`), `Vite` proxy configuration, and `JWT` authentication for end-to-end full-stack data persistence.

## Algorithm

1. Configure Express.js in `server/server.js` with `CORS`, JSON body parsing, Mongoose models, and REST endpoints (`/api/health`, `/api/auth/login`, `/api/complaints`, `/api/categories`).
2. Configure Vite in `client/vite.config.js` to proxy `/api` requests to the backend server running on `http://localhost:5000`.
3. Create a centralized `fetch` helper in `client/src/api.js` that attaches the `Bearer` JWT token and parses JSON responses.
4. Verify backend connectivity on load using `GET /api/health` and display the live API status badge in the React sidebar.
5. Implement full-stack CRUD operations from React components: submit complaints (`POST`), fetch records (`GET`), assign/update status (`PATCH`), and withdraw pending complaints (`DELETE`).

## Software Required

MongoDB / Node.js / Express.js / React

## Program

### `client/vite.config.js`

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5000",
    },
  },
});
```

### `client/src/api.js`

```js
export const api = async (path, method = "GET", body) => {
  const res = await fetch("/api" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + (localStorage.getItem("token") || ""),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
};
```

### `server/server.js` (Health & Full-Stack CRUD)

```js
app.get("/api/health", (_, res) => {
  res.json({ ok: true, service: "Campus Voice API", dbConnected: mongoose.connection.readyState === 1 });
});

app.delete("/api/complaints/:id", auth("student"), async (req, res) => {
  const c = await Complaint.findOneAndDelete({ cid: req.params.id, owner: req.user.id, status: "Pending" });
  c ? res.json({ deleted: c.cid }) : res.status(404).json({ error: "Only pending complaints can be withdrawn" });
});
```

### `client/src/App.jsx` (Health Check & CRUD Sync)

```jsx
const load = async () => {
  try {
    const h = await api("/health");
    setApiOk(Boolean(h.ok));
    setCs(await api("/complaints"));
    setCats(await api("/categories"));
  } catch (e) {
    if (e.message === "Please sign in") logout();
  }
};
```

## Output

![Figure 6.1: Full-Stack Portal Login Screen](./Output/01_fullstack_login.png)

![Figure 6.2: Student Home Connected to Backend API (:5000)](./Output/02_fullstack_student_home.png)

![Figure 6.3: Complaint Submitted via POST /api/complaints and Tracked Live](./Output/03_fullstack_submit_and_track.png)

![Figure 6.4: Admin Dashboard Synced with Backend Database](./Output/04_fullstack_admin_dashboard.png)

## Result

The React frontend was successfully connected to the Express.js and MongoDB backend via RESTful APIs and Vite proxy, enabling authenticated full-stack CRUD operations and real-time API health monitoring.
