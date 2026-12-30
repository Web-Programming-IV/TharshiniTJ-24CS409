import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { api } from "./api";

const SL = { Pending: "Pending", Progress: "In progress", Resolved: "Resolved", Rejected: "Rejected" };
const ST = Object.keys(SL);
const MG = [["🏠 Live Dashboard", "dash"], ["🔄 Live Status", "status"], ["📢 Broadcast Notice", "notice"]];
const SD = [["🏠 Live Home", "home"], ["📝 Submit Complaint", "submit"], ["🔍 Live Tracker", "track"], ["📢 Campus Notices", "notice"]];

const count = (l, k, v) => l.filter((x) => x[k] === v).length;
const Tag = ({ s }) => <span className={"tag " + s}>{SL[s]}</span>;
const Head = ({ t, s }) => (<><h1>{t}</h1><p className="sub">{s}</p></>);
const Stats = ({ l }) => (
  <div className="grid g4">{l.map(([b, s, c]) => <div key={s} className={"card stat " + (c || "")}><b>{b}</b><span>{s}</span></div>)}</div>
);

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
        <h2>Real-Time WebSocket Portal</h2>
        <p>Live complaint updates, status broadcasts, and instant campus notices powered by Socket.IO.</p>
      </div>
      <div className="lf">
        <form onSubmit={submit} noValidate>
          <h1>Sign in</h1><p className="sub">Connect to the real-time portal.</p>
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
            Demo:{" "}
            <button type="button" className="btn o" onClick={() => { setEmail(demo[0]); setPw(demo[1]); setErr(""); }}>
              Fill demo credentials
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}

const Feed = ({ feed }) => (
  <div className="card">
    <h2>Live WebSocket Activity Feed</h2>
    {feed.length ? (
      <ul className="feed">
        {feed.map((f) => (
          <li key={f.id}><span><b>{f.event}</b> · {f.text}</span><small>{f.time}</small></li>
        ))}
      </ul>
    ) : <p className="mu">Waiting for real-time WebSocket events...</p>}
  </div>
);

const Dash = ({ cs, feed }) => (
  <>
    <Head t="Live Dashboard" s="Updates automatically via Socket.IO when complaints arrive or change." />
    <Stats l={[
      [cs.length, "Total complaints"],
      [count(cs, "status", "Pending"), "Pending", "p"],
      [count(cs, "status", "Progress"), "In progress", "g"],
      [count(cs, "status", "Resolved"), "Resolved", "r"],
    ]} />
    <div className="grid g2" style={{ marginTop: 16 }}>
      <div className="card">
        <h2>Latest complaints</h2>
        <table>
          <thead><tr><th>ID</th><th>Title</th><th>Status</th></tr></thead>
          <tbody>{cs.slice(0, 5).map((x) => <tr key={x.id}><td>{x.id}</td><td>{x.title}</td><td><Tag s={x.status} /></td></tr>)}</tbody>
        </table>
      </div>
      <Feed feed={feed} />
    </div>
  </>
);

function Status({ cs, toast }) {
  const set = async (x, status) => {
    try {
      await api("/complaints/" + x.id, "PATCH", { status });
      toast("Broadcasted " + x.id + " -> " + SL[status]);
    } catch (e) { toast(e.message); }
  };
  return (
    <>
      <Head t="Live status management" s="Changes are pushed instantly to all connected students." />
      <div className="card">
        <table>
          <thead><tr><th>ID</th><th>Complaint</th><th>Department</th><th>Status</th></tr></thead>
          <tbody>
            {cs.map((x) => (
              <tr key={x.id}>
                <td>{x.id}</td><td>{x.title}</td><td>{x.department}</td>
                <td>
                  <select value={x.status} onChange={(e) => set(x, e.target.value)}>
                    {ST.map((s) => <option key={s} value={s}>{SL[s]}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Notice({ user, notices, socketRef, toast }) {
  const [text, setText] = useState("");
  const send = () => {
    if (!text.trim()) return toast("Enter a notice message");
    socketRef.current?.emit("notice:send", { text: text.trim(), sender: user.name });
    setText("");
  };
  return (
    <>
      <Head t="Live Campus Notices" s="Instant WebSocket broadcast channel." />
      {user.role === "admin" && (
        <div className="card" style={{ maxWidth: 640, marginBottom: 16 }}>
          <h2>Broadcast a live notice</h2>
          <div className="row" style={{ marginBottom: 0 }}>
            <input placeholder="e.g. Water supply restored in Block B" value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn o" onClick={send}>Send Live</button>
          </div>
        </div>
      )}
      <div className="card" style={{ maxWidth: 640 }}>
        <h2>Received notices</h2>
        {notices.length ? (
          <ul className="feed">
            {notices.map((n) => (
              <li key={n.id}><span><b>{n.sender}:</b> {n.text}</span><small>{n.time}</small></li>
            ))}
          </ul>
        ) : <p className="mu">No live notices yet.</p>}
      </div>
    </>
  );
}

const Home = ({ cs, feed, go }) => (
  <>
    <Head t="Live Student Home" s="Your complaint statuses update here in real time." />
    <Stats l={[
      [cs.length, "My complaints"],
      [cs.filter((x) => ["Pending", "Progress"].includes(x.status)).length, "Open", "g"],
      [count(cs, "status", "Resolved"), "Resolved", "r"],
    ]} />
    <div className="grid g2" style={{ marginTop: 16 }}>
      <div className="card">
        <h2>My complaints</h2>
        <table>
          <thead><tr><th>ID</th><th>Complaint</th><th>Status</th></tr></thead>
          <tbody>{cs.slice(0, 4).map((x) => <tr key={x.id}><td>{x.id}</td><td>{x.title}</td><td><Tag s={x.status} /></td></tr>)}</tbody>
        </table>
        <button className="btn" onClick={() => go("submit")}>Submit complaint</button>
      </div>
      <Feed feed={feed} />
    </div>
  </>
);

function Submit({ cats, toast, go, setTid }) {
  const [f, setF] = useState({ title: "", category: "", description: "" });
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const sub = async () => {
    try {
      const c = await api("/complaints", "POST", { ...f, category: f.category || cats[0]?.name });
      toast("Submitted " + c.id + " (broadcasted live)");
      setTid(c.id); go("track");
    } catch (e) { toast(e.message); }
  };
  return (
    <>
      <Head t="Submit complaint" s="Emits a real-time complaint:created WebSocket event." />
      <div className="card" style={{ maxWidth: 640 }}>
        <label htmlFor="t">Title</label><input id="t" value={f.title} onChange={on("title")} placeholder="Short summary" />
        <label htmlFor="c">Category</label>
        <select id="c" value={f.category} onChange={on("category")}>{cats.map((c) => <option key={c._id}>{c.name}</option>)}</select>
        <label htmlFor="d">Details</label><textarea id="d" rows="4" value={f.description} onChange={on("description")} placeholder="Describe the issue" />
        <button className="btn" onClick={sub}>Submit complaint</button>
      </div>
    </>
  );
}

function Track({ cs, tid, setTid }) {
  const x = cs.find((c) => c.id === tid) || cs[0];
  const step = x ? { Pending: 1, Progress: 2, Resolved: 3, Rejected: 3 }[x.status] : 0;
  return (
    <>
      <Head t="Live Tracker" s="Updates automatically without refreshing the page." />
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

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "null"));
  const [view, setView] = useState(null), [cs, setCs] = useState([]), [cats, setCats] = useState([]);
  const [msg, setMsg] = useState(""), [tid, setTid] = useState("");
  const [wsOk, setWsOk] = useState(false), [online, setOnline] = useState(1);
  const [feed, setFeed] = useState([]), [notices, setNotices] = useState([]);
  const socketRef = useRef(null);

  const toast = (m) => { setMsg(m); setTimeout(() => setMsg(""), 2600); };
  const pushFeed = (event, text) => setFeed((prev) => [{ id: Date.now() + Math.random(), event, text, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 8));
  const logout = () => { localStorage.clear(); setUser(null); setView(null); };

  const load = async () => {
    try {
      setCs(await api("/complaints"));
      setCats(await api("/categories"));
    } catch (e) {
      if (e.message === "Please sign in") logout();
    }
  };

  useEffect(() => {
    if (!user) return;
    setView((v) => v || (user.role === "admin" ? "dash" : "home"));
    load();

    const s = io("/", { transports: ["polling", "websocket"] });
    socketRef.current = s;
    s.on("connect", () => setWsOk(true));
    s.on("disconnect", () => setWsOk(false));
    s.on("clients:count", (n) => setOnline(n));
    s.on("complaint:created", (c) => {
      setCs((prev) => [c, ...prev.filter((x) => x.id !== c.id)]);
      pushFeed("complaint:created", `${c.id} — ${c.title}`);
      toast("New complaint: " + c.id);
    });
    s.on("complaint:updated", (c) => {
      setCs((prev) => prev.map((x) => (x.id === c.id ? c : x)));
      pushFeed("complaint:updated", `${c.id} marked ${SL[c.status]}`);
      toast(`${c.id} updated to ${SL[c.status]}`);
    });
    s.on("notice:new", (n) => {
      setNotices((prev) => [n, ...prev]);
      pushFeed("notice:new", n.text);
      toast("Notice: " + n.text);
    });
    return () => s.disconnect();
  }, [user]);

  if (!user) return <Login onLogin={setUser} />;
  const nav = user.role === "admin" ? MG : SD;

  return (
    <>
      <aside>
        <div className="brand">Campus Voice<small>WebSocket Edition</small></div>
        <div className="who">Signed in as {user.name}</div>
        <div className="ws-badge"><span className={"ws-dot" + (wsOk ? "" : " off")} />{wsOk ? `WS Live · ${online} online` : "Reconnecting..."}</div>
        <nav>{nav.map(([l, k]) => <button key={k} className={view === k ? "on" : ""} onClick={() => setView(k)}>{l}</button>)}</nav>
        <button className="logout" onClick={logout}>🚪 Logout</button>
      </aside>
      <main>
        {view === "dash" && <Dash cs={cs} feed={feed} />}
        {view === "status" && <Status cs={cs} toast={toast} />}
        {view === "notice" && <Notice user={user} notices={notices} socketRef={socketRef} toast={toast} />}
        {view === "home" && <Home cs={cs} feed={feed} go={setView} />}
        {view === "submit" && <Submit cats={cats} toast={toast} go={setView} setTid={setTid} />}
        {view === "track" && <Track cs={cs} tid={tid} setTid={setTid} />}
      </main>
      <div className={"toast " + (msg ? "show" : "")}>{msg}</div>
    </>
  );
}
