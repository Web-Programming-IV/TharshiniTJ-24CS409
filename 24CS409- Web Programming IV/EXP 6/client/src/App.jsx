import { useEffect, useState } from "react";
import { api } from "./api";

const SL = { Pending: "Pending", Progress: "In progress", Resolved: "Resolved", Rejected: "Rejected" };
const ST = Object.keys(SL);
const MG = [["🏠 Dashboard", "dash"], ["📋 All Complaints", "all"], ["📌 Assign Complaints", "assign"], ["🔄 Status Management", "status"], ["📂 Categories", "cats"]];
const SD = [["🏠 Home", "home"], ["📝 Submit Complaint", "submit"], ["📂 My Complaints", "mine"], ["🔍 Track Complaint", "track"], ["⭐ Feedback", "sfb"]];
const HC = ["ID", "Complaint", "Category", "Department", "Status", "Filed"];

const count = (l, k, v) => l.filter((x) => x[k] === v).length;
const depts = (cats) => [...new Set(cats.map((c) => c.department))];
const fdate = (d) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

const Tag = ({ s }) => <span className={"tag " + s}>{SL[s]}</span>;
const Head = ({ t, s }) => (<><h1>{t}</h1><p className="sub">{s}</p></>);
const Table = ({ cols, children }) => (
  <div className="wrap">
    <table><thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{children}</tbody></table>
  </div>
);
const Stats = ({ l }) => (
  <div className="grid g4">{l.map(([b, s, c]) => <div key={s} className={"card stat " + (c || "")}><b>{b}</b><span>{s}</span></div>)}</div>
);
const Bars = ({ items }) => {
  const m = Math.max(1, ...items.map((i) => i[1]));
  return items.map(([k, n]) => <div className="bar" key={k}><em>{k}</em><i style={{ width: (n / m) * 100 + "%", minWidth: 4 }} /><span>{n}</span></div>);
};
const Rows = ({ list }) => list.map((x) => (
  <tr key={x.id}><td>{x.id}</td><td>{x.title}</td><td>{x.category}</td><td>{x.department}</td><td><Tag s={x.status} /></td><td>{fdate(x.date)}</td></tr>
));

function Login({ onLogin }) {
  const [role, setRole] = useState("student"), [email, setEmail] = useState(""), [pw, setPw] = useState(""), [err, setErr] = useState("");
  const demo = role === "student" ? ["student@campus.edu", "student123"] : ["admin@campus.edu", "admin123"];
  const submit = async (e) => {
    e.preventDefault();
    if (!email || !pw) return setErr("Enter your email and password.");
    try {
      const d = await api("/auth/login", "POST", { email, password: pw, role });
      localStorage.setItem("token", d.token);
      localStorage.setItem("user", JSON.stringify(d.user));
      onLogin(d.user);
    } catch (x) { setErr(x.message); }
  };
  return (
    <div id="login">
      <div className="lh">
        <div className="brand" style={{ padding: "0 0 28px" }}>Campus Voice</div>
        <h2>Connected Full-Stack Portal</h2>
        <p>React frontend communicating with Express REST APIs and MongoDB persistence.</p>
      </div>
      <div className="lf">
        <form onSubmit={submit} noValidate>
          <h1>Sign in</h1><p className="sub">Choose how you are signing in.</p>
          <div className="tabs">
            {["student", "admin"].map((r) => (
              <button type="button" key={r} className={role === r ? "on" : ""} onClick={() => { setRole(r); setErr(""); }}>
                {r === "student" ? "Student login" : "Admin login"}
              </button>
            ))}
          </div>
          <label htmlFor="e">{role === "student" ? "Student" : "Admin"} email</label>
          <input id="e" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={demo[0]} />
          <label htmlFor="p">Password</label>
          <input id="p" type="password" value={pw} onChange={(e) => setPw(e.target.value)} />
          <div className="err" role="alert">{err}</div>
          <button className="btn" style={{ width: "100%", marginTop: 4 }}>Sign in</button>
          <p className="mu" style={{ fontSize: 13 }}>
            Demo accounts:{" "}
            <button type="button" className="btn o" onClick={() => { setEmail(demo[0]); setPw(demo[1]); setErr(""); }}>
              Fill demo credentials
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}

const Dash = ({ cs }) => (
  <>
    <Head t="Dashboard" s="Live overview fetched from Express & MongoDB." />
    <Stats l={[
      [cs.length, "Total complaints"],
      [count(cs, "status", "Pending"), "Awaiting assignment", "p"],
      [count(cs, "status", "Progress"), "In progress", "g"],
      [count(cs, "status", "Resolved"), "Resolved", "r"],
    ]} />
    <div className="grid g2" style={{ marginTop: 16 }}>
      <div className="card"><h2>By category</h2><Bars items={[...new Set(cs.map((x) => x.category))].map((k) => [k, count(cs, "category", k)])} /></div>
      <div className="card"><h2>By status</h2><Bars items={ST.map((k) => [SL[k], count(cs, "status", k)])} /></div>
    </div>
    <div className="card" style={{ marginTop: 16 }}><h2>Latest complaints</h2><Table cols={HC}><Rows list={cs.slice(0, 5)} /></Table></div>
  </>
);

function All({ cs, cats }) {
  const [q, setQ] = useState(""), [c, setC] = useState(""), [s, setS] = useState("");
  const r = cs.filter((x) => (!q || (x.title + x.id).toLowerCase().includes(q.toLowerCase())) && (!c || x.category === c) && (!s || x.status === s));
  return (
    <>
      <Head t="All complaints" s="Search and filter records retrieved from /api/complaints." />
      <div className="card">
        <div className="row">
          <input placeholder="Search by title or ID" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={c} onChange={(e) => setC(e.target.value)}><option value="">All categories</option>{cats.map((x) => <option key={x._id}>{x.name}</option>)}</select>
          <select value={s} onChange={(e) => setS(e.target.value)}><option value="">All statuses</option>{ST.map((x) => <option key={x} value={x}>{SL[x]}</option>)}</select>
        </div>
        {r.length ? <Table cols={HC}><Rows list={r} /></Table> : <p className="mu">No complaints match these filters.</p>}
      </div>
    </>
  );
}

function Assign({ cs, cats, load, toast }) {
  const [sel, setSel] = useState({});
  const p = cs.filter((x) => x.status === "Pending");
  const go = async (x) => {
    try {
      await api("/complaints/" + x.id, "PATCH", { department: sel[x.id] || x.department, status: "Progress" });
      toast(x.id + " assigned via PATCH /api/complaints");
      load();
    } catch (e) { toast(e.message); }
  };
  return (
    <>
      <Head t="Assign complaints" s="Route pending complaints to departments via PATCH API." />
      <div className="card">
        {p.length ? (
          <Table cols={["ID", "Complaint", "Department", "Action"]}>
            {p.map((x) => (
              <tr key={x.id}>
                <td>{x.id}</td><td>{x.title}</td>
                <td>
                  <select value={sel[x.id] || x.department} onChange={(e) => setSel({ ...sel, [x.id]: e.target.value })}>
                    {depts(cats).map((d) => <option key={d}>{d}</option>)}
                  </select>
                </td>
                <td><button className="btn o" onClick={() => go(x)}>Assign</button></td>
              </tr>
            ))}
          </Table>
        ) : <p className="mu">No pending complaints.</p>}
      </div>
    </>
  );
}

function Status({ cs, load, toast }) {
  const set = async (x, status) => {
    try {
      await api("/complaints/" + x.id, "PATCH", { status });
      toast(x.id + " updated to " + SL[status]);
      load();
    } catch (e) { toast(e.message); }
  };
  return (
    <>
      <Head t="Status management" s="Persist status updates directly to MongoDB." />
      <div className="card">
        <Table cols={["ID", "Complaint", "Status"]}>
          {cs.map((x) => (
            <tr key={x.id}>
              <td>{x.id}</td><td>{x.title}</td>
              <td>
                <select value={x.status} onChange={(e) => set(x, e.target.value)}>
                  {ST.map((s) => <option key={s} value={s}>{SL[s]}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </Table>
      </div>
    </>
  );
}

function Cats({ cs, cats, load, toast }) {
  const [n, setN] = useState(""), [d, setD] = useState("");
  const add = async () => {
    try {
      await api("/categories", "POST", { name: n, department: d });
      setN(""); setD(""); load(); toast("Category added");
    } catch (e) { toast(e.message); }
  };
  return (
    <>
      <Head t="Categories" s="Manage complaint categories stored in MongoDB." />
      <div className="card">
        <Table cols={["Category", "Volume", "Routed to"]}>
          {cats.map((c) => <tr key={c._id}><td>{c.name}</td><td>{count(cs, "category", c.name)} complaints</td><td>{c.department}</td></tr>)}
        </Table>
        <div className="row" style={{ marginTop: 14 }}>
          <input placeholder="New category name" value={n} onChange={(e) => setN(e.target.value)} />
          <input placeholder="Department (optional)" value={d} onChange={(e) => setD(e.target.value)} />
          <button className="btn o" onClick={add}>Add category</button>
        </div>
      </div>
    </>
  );
}

const Home = ({ cs, go }) => (
  <>
    <Head t="Welcome back" s="Connected to Express API on /api — your data is synced." />
    <Stats l={[
      [cs.length, "My complaints"],
      [cs.filter((x) => ["Pending", "Progress"].includes(x.status)).length, "Open", "g"],
      [count(cs, "status", "Resolved"), "Resolved", "r"],
    ]} />
    <div className="card" style={{ marginTop: 16 }}>
      <h2>Recent activity</h2>
      <Table cols={["ID", "Complaint", "Status"]}>
        {cs.slice(0, 3).map((x) => <tr key={x.id}><td>{x.id}</td><td>{x.title}</td><td><Tag s={x.status} /></td></tr>)}
      </Table>
      <button className="btn" onClick={() => go("submit")}>Submit a complaint</button>
    </div>
  </>
);

function Submit({ cats, load, toast, go, setTid }) {
  const [f, setF] = useState({ title: "", category: "", description: "" });
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const sub = async () => {
    try {
      const c = await api("/complaints", "POST", { ...f, category: f.category || cats[0]?.name });
      toast("Submitted " + c.id + " to backend");
      setTid(c.id); load(); go("track");
    } catch (e) { toast(e.message); }
  };
  return (
    <>
      <Head t="Submit complaint" s="Sends a POST /api/complaints request to the backend." />
      <div className="card" style={{ maxWidth: 640 }}>
        <label htmlFor="t">Title</label><input id="t" value={f.title} onChange={on("title")} placeholder="Short summary" />
        <label htmlFor="c">Category</label>
        <select id="c" value={f.category} onChange={on("category")}>{cats.map((c) => <option key={c._id}>{c.name}</option>)}</select>
        <label htmlFor="d">Details</label><textarea id="d" rows="5" value={f.description} onChange={on("description")} placeholder="Describe the issue" />
        <button className="btn" onClick={sub}>Submit complaint</button>
      </div>
    </>
  );
}

function Mine({ cs, load, toast, go, setTid }) {
  const del = async (id) => {
    try {
      await api("/complaints/" + id, "DELETE");
      toast(id + " withdrawn");
      load();
    } catch (e) { toast(e.message); }
  };
  return (
    <>
      <Head t="My complaints" s="Manage complaints fetched from the backend." />
      <div className="card">
        <Table cols={["ID", "Complaint", "Category", "Status", "Actions"]}>
          {cs.map((x) => (
            <tr key={x.id}>
              <td>{x.id}</td><td>{x.title}</td><td>{x.category}</td><td><Tag s={x.status} /></td>
              <td style={{ display: "flex", gap: 8 }}>
                <button className="btn o" onClick={() => { setTid(x.id); go("track"); }}>Track</button>
                {x.status === "Pending" && <button className="btn d" onClick={() => del(x.id)}>Withdraw</button>}
              </td>
            </tr>
          ))}
        </Table>
      </div>
    </>
  );
}

function Track({ cs, tid, setTid }) {
  const x = cs.find((c) => c.id === tid) || cs[0];
  const step = x ? { Pending: 1, Progress: 2, Resolved: 3, Rejected: 3 }[x.status] : 0;
  return (
    <>
      <Head t="Track complaint" s="Live progress from backend database." />
      <div className="card" style={{ maxWidth: 640 }}>
        <select value={x?.id || ""} onChange={(e) => setTid(e.target.value)}>
          {cs.map((c) => <option key={c.id} value={c.id}>{c.id} · {c.title}</option>)}
        </select>
        {x && (
          <>
            <h2 style={{ marginTop: 16 }}>{x.title}</h2>
            <p className="mu">Routed to {x.department} · <Tag s={x.status} /></p>
            <div className="steps">
              <div className={step >= 1 ? "d" : ""}>Submitted</div>
              <div className={step >= 2 ? "d" : ""}>In Progress</div>
              <div className={step >= 3 ? "d" : ""}>{x.status === "Rejected" ? "Rejected" : "Resolved"}</div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function Rate({ x, load, toast }) {
  const [n, setN] = useState(x.rating || 0), [c, setC] = useState(x.comment || "");
  const send = async () => {
    if (!n) return toast("Choose a star rating");
    try {
      await api("/complaints/" + x.id + "/feedback", "POST", { rating: n, comment: c });
      toast("Feedback saved"); load();
    } catch (e) { toast(e.message); }
  };
  return (
    <div className="card" style={{ maxWidth: 640, marginBottom: 14 }}>
      <h2>{x.id} · {x.title}</h2>
      <div className="stars">{[1, 2, 3, 4, 5].map((i) => <button type="button" key={i} className={i <= n ? "on" : ""} onClick={() => setN(i)}>★</button>)}</div>
      <textarea rows="2" placeholder="Optional comment" value={c} onChange={(e) => setC(e.target.value)} />
      <button className="btn" onClick={send}>Send feedback</button>
    </div>
  );
}
const Sfb = (p) => (<><Head t="Feedback" s="Rate resolved complaints." />{p.cs.filter((x) => x.status === "Resolved").map((x) => <Rate key={x.id} x={x} load={p.load} toast={p.toast} />)}</>);

const VIEWS = { dash: Dash, all: All, assign: Assign, status: Status, cats: Cats, home: Home, submit: Submit, mine: Mine, track: Track, sfb: Sfb };

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "null"));
  const [view, setView] = useState(null), [cs, setCs] = useState([]), [cats, setCats] = useState([]);
  const [msg, setMsg] = useState(""), [tid, setTid] = useState(""), [apiOk, setApiOk] = useState(false);

  const toast = (m) => { setMsg(m); setTimeout(() => setMsg(""), 2400); };
  const logout = () => { localStorage.clear(); setUser(null); setView(null); };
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

  useEffect(() => {
    if (user) {
      setView((v) => v || (user.role === "admin" ? "dash" : "home"));
      load();
    }
  }, [user]);

  if (!user) return <Login onLogin={setUser} />;
  const V = VIEWS[view] || (() => null);
  const nav = user.role === "admin" ? MG : SD;

  return (
    <>
      <aside>
        <div className="brand">Campus Voice<small>Full-Stack Portal</small></div>
        <div className="who">Signed in as {user.name}</div>
        <div className="api-badge"><span className={"api-dot" + (apiOk ? "" : " off")} />{apiOk ? "API Connected (:5000)" : "Connecting..."}</div>
        <nav>{nav.map(([l, k]) => <button key={k} className={view === k ? "on" : ""} onClick={() => setView(k)}>{l}</button>)}</nav>
        <button className="logout" onClick={logout}>🚪 Logout</button>
      </aside>
      <main><V cs={cs} cats={cats} load={load} toast={toast} go={setView} tid={tid} setTid={setTid} /></main>
      <div className={"toast " + (msg ? "show" : "")}>{msg}</div>
    </>
  );
}
