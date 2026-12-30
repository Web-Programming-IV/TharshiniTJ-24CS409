# EXPERIMENT 05

## Title

Form Validation & Error Handling in React

## Aim

To implement client-side and server-side form validation along with centralized API error handling in `React` so users receive clear inline alerts and toast notifications.

## Algorithm

1. Disable native browser validation popups using `noValidate` on the `Login` `<form>` and handle submission with `e.preventDefault()`.
2. Validate empty email and password fields in `Login` before sending a request, displaying inline errors inside `<div className="err" role="alert">`.
3. Centralize error parsing in `client/src/api.js` so any non-OK response throws an `Error` with the JSON error message from Express.
4. Wrap form submissions in `Submit`, `Cats`, `Assign`, `Status`, and `Rate` inside `try/catch` blocks and show error/success feedback using the `toast()` helper.
5. Enforce server-side validation in `server/server.js` returning HTTP `400` (missing or duplicate fields), `401` (bad credentials/token), `403` (role mismatch), and `404` (not found).
6. Handle expired sessions in `load()` by automatically invoking `logout()` when the backend returns `Please sign in`.

## Software Required

MongoDB / Node.js / Express.js / React

## Program

### `client/src/api.js` (Centralized Error Handling)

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

### `client/src/App.jsx` (Login Validation & Toast Feedback)

```jsx
function Login({ onLogin }) {
  const [role, setRole] = useState("student"), [email, setEmail] = useState(""), [pw, setPw] = useState(""), [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    if (!email || !pw) return setErr("Enter your email and password.");
    try {
      const d = await api("/auth/login", "POST", { email, password: pw, role });
      localStorage.setItem("token", d.token); localStorage.setItem("user", JSON.stringify(d.user));
      onLogin(d.user);
    } catch (x) { setErr(x.message); }
  };
  return (
    <form onSubmit={submit} noValidate>
      <div className="err" role="alert">{err}</div>
      <button className="btn">Sign in</button>
    </form>
  );
}
```

### `server/server.js` (Server-Side Validation & Status Codes)

```js
app.post("/api/complaints", auth("student"), async (req, res) => {
  const { title, category, description } = req.body;
  if (!title || !category || !description) return res.status(400).json({ error: "Title, category and details are required" });
  const cat = await Category.findOne({ name: category });
  const n = await Complaint.countDocuments();
  const c = await Complaint.create({ cid: "CMP-" + (1001 + n), title, description, category, department: cat ? cat.department : "Student Welfare", owner: req.user.id });
  res.status(201).json(pub(c));
});

app.post("/api/categories", auth("admin"), async (req, res) => {
  if (!req.body.name) return res.status(400).json({ error: "Category name is required" });
  try { res.status(201).json(await Category.create({ name: req.body.name.trim(), department: req.body.department || "Student Welfare" })); }
  catch { res.status(400).json({ error: "That category already exists" }); }
});
```

## Output

![Figure 5.1: Client Validation Alert for Empty Login Fields](./Output/01_validation_empty_login_fields.png)

![Figure 5.2: Server HTTP 401 Validation Message for Wrong Password](./Output/02_validation_wrong_credentials.png)

![Figure 5.3: Toast Error Message on Empty Complaint Submission](./Output/03_validation_empty_complaint_toast.png)

![Figure 5.4: Toast Validation Message When Sending Feedback Without Rating](./Output/04_validation_feedback_rating_toast.png)

## Result

Client-side and server-side form validation with centralized React error handling was successfully implemented and verified across login, complaint submission, category creation, and feedback forms.
