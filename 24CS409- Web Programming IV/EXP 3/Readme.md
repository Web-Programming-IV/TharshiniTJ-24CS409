# EXPERIMENT 03

## Title

Building the Frontend with React

## Aim

To build an interactive single-page React frontend using `Vite` with reusable functional components, `props`, `useState` and `useEffect` hooks, controlled inputs, and dynamic view switching.

## Algorithm

1. Create the HTML host page in `client/index.html` and mount `<App />` in `client/src/main.jsx`.
2. Define reusable functional components (`Tag`, `Head`, `Table`, `Stats`, `Bars`, `Rows`, `Msg`) receiving data via props in `client/src/App.jsx`.
3. Manage interactive UI state (selected view, search query, category/status filters, complaint form inputs, and toast notifications) with `useState`.
4. Use `useEffect` to load complaints and categories from the API whenever a user signs in.
5. Implement Admin views (`Dash`, `All`, `Cats`, `Depts`, `Assign`, `Status`, `Fb`, `Rep`, `SettingsView`) and Student views (`Home`, `Submit`, `Mine`, `Track`, `Hist`, `Sfb`) with conditional rendering and list keys.
6. Apply responsive layout and light/dark theme variables from `client/src/styles.css`.

## Software Required

MongoDB / Node.js / Express.js / React

## Program

### `client/package.json`

```json
{
  "name": "complaint-client",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.1",
    "vite": "^5.4.0"
  }
}
```

### `client/index.html`

```html
<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Campus Complaint Portal</title></head>
<body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body></html>
```

### `client/src/App.jsx` (Reusable Components & Dynamic Views)

```jsx
import { useEffect, useState } from "react";
import { api } from "./api";

const SL = { Pending: "Pending", Progress: "In progress", Resolved: "Resolved", Rejected: "Rejected" }, ST = Object.keys(SL);
const MG = [["🏠 Dashboard", "dash"], ["📋 All Complaints", "all"], ["📂 Categories", "cats"], ["🏢 Departments", "depts"], ["📌 Assign Complaints", "assign"], ["🔄 Status Management", "status"], ["⭐ Feedback", "fb"], ["📊 Reports", "rep"], ["⚙️ Settings", "set"]];
const SD = [["🏠 Home", "home"], ["📝 Submit Anonymous Complaint", "submit"], ["📂 My Complaints", "mine"], ["🔍 Track Complaint", "track"], ["🕘 Complaint History", "hist"], ["⭐ Feedback", "sfb"]];
const HC = ["ID", "Complaint", "Category", "Department", "Status", "Filed"];
const count = (l, k, v) => l.filter((x) => x[k] === v).length;
const depts = (cats) => [...new Set(cats.map((c) => c.department))];
const fdate = (d) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

const Tag = ({ s }) => <span className={"tag " + s}>{SL[s]}</span>;
const Head = ({ t, s }) => (<><h1>{t}</h1><p className="sub">{s}</p></>);
const Table = ({ cols, children }) => (<div className="wrap"><table><thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{children}</tbody></table></div>);
const Stats = ({ l }) => (<div className="grid g4">{l.map(([b, s, c]) => <div key={s} className={"card stat " + (c || "")}><b>{b}</b><span>{s}</span></div>)}</div>);
const Bars = ({ items }) => { const m = Math.max(1, ...items.map((i) => i[1])); return items.map(([k, n]) => <div className="bar" key={k}><em>{k}</em><i style={{ width: (n / m) * 100 + "%", minWidth: 4 }} /><span>{n}</span></div>); };
const Rows = ({ list }) => list.map((x) => <tr key={x.id}><td>{x.id}</td><td>{x.title}</td><td>{x.category}</td><td>{x.department}</td><td><Tag s={x.status} /></td><td>{fdate(x.date)}</td></tr>);

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "null"));
  const [view, setView] = useState(null), [cs, setCs] = useState([]), [cats, setCats] = useState([]), [msg, setMsg] = useState(""), [tid, setTid] = useState("");
  const toast = (m) => { setMsg(m); setTimeout(() => setMsg(""), 2200); };
  const logout = () => { localStorage.clear(); setUser(null); setView(null); };
  const load = async () => { try { setCs(await api("/complaints")); setCats(await api("/categories")); } catch (e) { if (e.message === "Please sign in") logout(); } };
  useEffect(() => { if (user) { setView((v) => v || (user.role === "admin" ? "dash" : "home")); load(); } }, [user]);
  if (!user) return <Login onLogin={setUser} />;
  const V = VIEWS[view] || (() => null), nav = user.role === "admin" ? MG : SD;
  return (<>
    <aside>
      <div className="brand">Campus Voice<small>Complaint portal</small></div>
      <div className="who">Signed in as {user.role === "admin" ? "Admin" : "Student"}</div>
      <nav aria-label="Main">{nav.map(([l, v]) => <button key={v} className={v === view ? "on" : ""} onClick={() => setView(v)}>{l}</button>)}</nav>
      <button className="logout" onClick={logout}>🚪 Logout</button>
    </aside>
    <main><V cs={cs} cats={cats} load={load} toast={toast} go={setView} tid={tid} setTid={setTid} /></main>
    <div className="toast" role="status" style={{ opacity: msg ? 1 : 0 }}>{msg}</div>
  </>);
}
```

## Output

![Figure 3.1: All Complaints Component with Dynamic Status Filter Applied](./Output/01_react_all_complaints_filter.png)

![Figure 3.2: Submit Complaint Controlled Form Component](./Output/02_react_submit_complaint_form.png)

![Figure 3.3: Track Complaint Progress Steps](./Output/03_react_track_complaint_steps.png)

## Result

The React frontend was successfully implemented with reusable components, hooks, dynamic filtering, controlled forms, and responsive styling.
