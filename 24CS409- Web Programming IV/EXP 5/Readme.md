Aim
To implement client-side and server-side form validation along with centralized API error handling in React so users receive clear inline alerts and toast notifications.

Algorithm
1.	Disable native browser validation popups using noValidate on the Login <form> and handle submission with e.preventDefault().
2.	Validate empty email and password fields in Login before sending a request, displaying inline errors inside <div className='err' role='alert'>.
3.	Centralize error parsing in client/src/api.js so any non-OK response throws an Error with the JSON error message from Express.
4.	Wrap form submissions in Submit, Cats, Assign, Status, and Rate inside try/catch blocks and show error/success feedback using the toast() helper.
5.	Enforce server-side validation in server/server.js returning HTTP 400 (missing or duplicate fields), 401 (bad credentials/token), 403 (role mismatch), and 404 (not found).
6.	Handle expired sessions in load() by automatically invoking logout() when the backend returns 'Please sign in'.

Program
EXP 5/client/src/api.js (Centralized Error Handling)
export const api = async (path, method = "GET", body) => {
  const r = await fetch("/api" + path, { method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + (localStorage.getItem("token") || "") }, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Something went wrong");
  return d;
};
EXP 5/client/src/App.jsx (Login Validation)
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
EXP 5/client/src/App.jsx (Submit, Category & Feedback Validation + Toast)
function Cats({ cs, cats, load, toast }) {
  const [n, setN] = useState(""), [d, setD] = useState("");
  const add = async () => { try { await api("/categories", "POST", { name: n, department: d }); setN(""); setD(""); load(); toast("Category added"); } catch (e) { toast(e.message); } };
  return (<><Head t="Categories" s="Complaint types students can choose from." /><div className="card">
    <Table cols={["Category", "Volume", "Routed to"]}>{cats.map((c) => <tr key={c._id}><td>{c.name}</td><td>{count(cs, "category", c.name)} complaints</td><td>{c.department}</td></tr>)}</Table>
    <div className="row" style={{ marginTop: 14 }}><input placeholder="New category name" aria-label="New category" value={n} onChange={(e) => setN(e.target.value)} /><input placeholder="Department (optional)" aria-label="Department" value={d} onChange={(e) => setD(e.target.value)} /><button className="btn o" onClick={add}>Add category</button></div></div></>);
}
 
 
function Submit({ cats, load, toast, go, setTid }) {
  const [f, setF] = useState({ title: "", category: "", description: "" }), on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const sub = async () => { try { const c = await api("/complaints", "POST", { ...f, category: f.category || cats[0]?.name }); toast("Submitted. Your ID is " + c.id); setTid(c.id); load(); go("track"); } catch (e) { toast(e.message); } };
  return (<><Head t="Submit anonymous complaint" s="Your name is never attached to this complaint." /><div className="card" style={{ maxWidth: 640 }}>
    <label htmlFor="t">Title</label><input id="t" value={f.title} onChange={on("title")} placeholder="Short summary" />
    <label htmlFor="c">Category</label><select id="c" value={f.category} onChange={on("category")}>{cats.map((c) => <option key={c._id}>{c.name}</option>)}</select>
    <label htmlFor="d">Details</label><textarea id="d" rows="5" value={f.description} onChange={on("description")} placeholder="What happened, where and when?" />
    <button className="btn" onClick={sub}>Submit complaint</button></div></>);
}
 
 
function Rate({ x, load, toast }) {
  const [n, setN] = useState(x.rating || 0), [c, setC] = useState(x.comment || "");
  const send = async () => { if (!n) return toast("Choose a star rating"); try { await api("/complaints/" + x.id + "/feedback", "POST", { rating: n, comment: c }); toast("Thanks for your feedback"); load(); } catch (e) { toast(e.message); } };
  return (<div className="card" style={{ maxWidth: 640, marginBottom: 14 }}><h2>{x.id} · {x.title}</h2>
    <div className="stars">{[1, 2, 3, 4, 5].map((i) => <button type="button" key={i} aria-label={i + " stars"} className={i <= n ? "on" : ""} onClick={() => setN(i)}>★</button>)}</div>
    <textarea rows="2" aria-label="Comment" placeholder="Optional comment" value={c} onChange={(e) => setC(e.target.value)} /><button className="btn" onClick={send}>Send feedback</button></div>);
}
const Sfb = (p) => (<><Head t="Feedback" s="Rate how your resolved complaints were handled." />{p.cs.filter((x) => x.status === "Resolved").map((x) => <Rate key={x.id} x={x} load={p.load} toast={p.toast} />)}</>);
 
const VIEWS = { dash: Dash, all: All, cats: Cats, depts: Depts, assign: Assign, status: Status, fb: Fb, rep: Rep, set: SettingsView, home: Home, submit: Submit, mine: Mine, track: Track, hist: Hist, sfb: Sfb };
 
export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "null"));
  const [view, setView] = useState(null), [cs, setCs] = useState([]), [cats, setCats] = useState([]), [msg, setMsg] = useState(""), [tid, setTid] = useState("");
  const toast = (m) => { setMsg(m); setTimeout(() => setMsg(""), 2200); };
  const logout = () => { localStorage.clear(); setUser(null); setView(null); };
  const load = async () => { try { setCs(await api("/complaints")); setCats(await api("/categories")); } catch (e) { if (e.message === "Please sign in") logout(); } };
  useEffect(() => { if (user) { setView((v) => v || (user.role === "admin" ? "dash" : "home")); load(); } }, [user]);
  if (!user) return <Login onLogin={setUser} />;
  const V = VIEWS[view] || (() => null), nav = user.role === "admin" ? MG : SD;
EXP 5/server/server.js (Server-Side Validation & Status Codes)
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





Result
Client-side and server-side form validation with centralized React error handling was successfully implemented and verified across login, complaint submission, category creation, and feedback forms.
