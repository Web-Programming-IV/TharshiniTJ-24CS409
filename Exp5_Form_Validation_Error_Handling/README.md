# Experiment 5: Form Validation & Error Handling in React

## Aim
To validate form input on the client and server and display meaningful error messages to the user.

## Approach in this project
Two layers: (1) client-side checks before sending, (2) server-side validation that returns a JSON `{ error }` with an HTTP status code, which React shows to the user.

## 1. Client-side validation: Login form (client/src/App.jsx)
```jsx
  const submit = async (e) => {
    e.preventDefault();
    if (!email || !pw) return setErr("Enter your email and password.");
    try { const d = await api("/auth/login", "POST", { email, password: pw, role }); localStorage.setItem("token", d.token); localStorage.setItem("user", JSON.stringify(d.user)); onLogin(d.user); }
    catch (x) { setErr(x.message); }
  };
```
- `e.preventDefault()` stops the page reload; `noValidate` on `<form>` lets React control messages
- Empty-field check shows "Enter your email and password."
- Error is rendered in `<div className="err" role="alert">{err}</div>`; it clears when the role tab changes

## 2. Client-side check: Feedback form (client/src/App.jsx)
```jsx
  const send = async () => { if (!n) return toast("Choose a star rating"); try { await api("/complaints/" + x.id + "/feedback", "POST", { rating: n, comment: c }); toast("Thanks for your feedback"); load(); } catch (e) { toast(e.message); } };
```

## 3. Centralised error handling for API calls (client/src/api.js)
```js
export const api = async (path, method = "GET", body) => {
  const r = await fetch("/api" + path, { method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + (localStorage.getItem("token") || "") }, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Something went wrong");
  return d;
};
```
Any non-OK response throws `Error(d.error)`, so every component can use `try/catch` and show the server's message.

## 4. Showing errors with a toast (client/src/App.jsx)
```jsx
  const toast = (m) => { setMsg(m); setTimeout(() => setMsg(""), 2200); };
```
Used in forms, for example the Submit complaint and Add category handlers:
```jsx
try { ...await api("/complaints", "POST", {...}); toast("Submitted. Your ID is " + c.id); }
catch (e) { toast(e.message); }
```

## 5. Server-side validation (server/server.js)
```js
  if (!title || !category || !description) return res.status(400).json({ error: "Title, category and details are required" });
  if (!req.body.name) return res.status(400).json({ error: "Category name is required" });
    if (role && u.role !== role) return res.status(403).json({ error: "Not allowed" });
  } catch { res.status(401).json({ error: "Please sign in" }); }
  if (!u || !(await bcrypt.compare(password || "", u.password))) return res.status(401).json({ error: "Incorrect email or password for this login type" });
  c ? res.json(pub(c)) : res.status(404).json({ error: "Complaint not found" });
  if (!c) return res.status(404).json({ error: "Only your resolved complaints can be rated" });
```
| Status | Meaning in this app |
|---|---|
| 400 | Missing title/category/details, empty category name, duplicate category |
| 401 | Wrong credentials, or missing/expired token |
| 403 | Role not allowed (e.g. student calling admin route) |
| 404 | Complaint not found / not eligible for feedback |

## 6. Session expiry handling (client/src/App.jsx)
```jsx
  const load = async () => { try { setCs(await api("/complaints")); setCats(await api("/categories")); } catch (e) { if (e.message === "Please sign in") logout(); } };
```

## Test cases
| Input | Expected result |
|---|---|
| Login with empty fields | "Enter your email and password." |
| Login with wrong password | "Incorrect email or password for this login type" |
| Submit complaint with empty title | "Title, category and details are required" |
| Add category with empty name | "Category name is required" |
| Add an existing category | "That category already exists" |
| Send feedback without choosing stars | "Choose a star rating" |

## Procedure
Run backend and frontend (see Experiment 1) and try each test case above.

## Result
Invalid input is caught on the client and server, and users see clear error messages instead of failures.
