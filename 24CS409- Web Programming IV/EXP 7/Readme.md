# EXPERIMENT 07

## Title

Real-Time Web Application using WebSockets

## Aim

To build a real-time full-stack web application using `Socket.IO` WebSockets between `Node.js`/`Express` and `React` so complaint submissions, status updates, and campus notices synchronize instantly across all connected clients without page refresh.

## Algorithm

1. Wrap the Express application with Node's `http.createServer()` and attach a `Socket.IO` `Server` instance in `server/server.js`.
2. Track active WebSocket connections and broadcast `clients:count` whenever clients connect or disconnect.
3. Emit `complaint:created` on `POST /api/complaints` and `complaint:updated` on `PATCH /api/complaints/:id` to all connected clients.
4. Configure Vite in `client/vite.config.js` to proxy both `/api` and `/socket.io` (with `ws: true`) to the backend server.
5. Connect `socket.io-client` in `client/src/App.jsx` inside `useEffect()` and update React state and the Live WebSocket Activity Feed on incoming events.
6. Implement real-time campus notice broadcasting using `socket.emit("notice:send")` from Admin and `socket.on("notice:new")` on all clients.

## Software Required

MongoDB / Node.js / Express.js / React / Socket.IO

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
      "/socket.io": {
        target: "http://localhost:5000",
        ws: true,
        changeOrigin: true,
      },
    },
  },
});
```

### `server/server.js` (Socket.IO Events)

```js
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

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
```

### `client/src/App.jsx` (Socket.IO Client Listener)

```jsx
useEffect(() => {
  if (!user) return;
  load();
  const s = io("/", { transports: ["polling", "websocket"] });
  socketRef.current = s;
  s.on("connect", () => setWsOk(true));
  s.on("disconnect", () => setWsOk(false));
  s.on("clients:count", (n) => setOnline(n));
  s.on("complaint:created", (c) => {
    setCs((prev) => [c, ...prev.filter((x) => x.id !== c.id)]);
    pushFeed("complaint:created", `${c.id} — ${c.title}`);
  });
  s.on("complaint:updated", (c) => {
    setCs((prev) => prev.map((x) => (x.id === c.id ? c : x)));
    pushFeed("complaint:updated", `${c.id} marked ${SL[c.status]}`);
  });
  s.on("notice:new", (n) => {
    setNotices((prev) => [n, ...prev]);
    pushFeed("notice:new", n.text);
  });
  return () => s.disconnect();
}, [user]);
```

## Output

![Figure 7.1: Student Live Tracker Updated via WebSocket Without Refresh](./Output/01_ws_student_live_tracker.png)

![Figure 7.2: Admin Live Dashboard with Real-Time WebSocket Activity Feed](./Output/02_ws_admin_live_dashboard.png)

![Figure 7.3: Admin Broadcasting Live Campus Notice over Socket.IO](./Output/03_ws_admin_broadcast_notice.png)

![Figure 7.4: Student Receiving Live Campus Notice in Real Time](./Output/04_ws_student_live_notices.png)

## Result

A real-time WebSocket-enabled Campus Voice application was successfully implemented using `Socket.IO`, `Express`, and `React`, delivering instant complaint updates, live activity feeds, and real-time campus notices across connected clients.
