# Experiment 3: Building the Frontend with React

## Aim
To build a single-page frontend with React (Vite) that consumes the REST API.

## Files
- `client/index.html`, `client/src/main.jsx`: entry point, mounts `<App />`
- `client/src/App.jsx`: all components and views
- `client/src/api.js`: fetch wrapper for API calls
- `client/src/styles.css`: styling (light/dark theme)
- `client/vite.config.js`: dev server on 5173, proxy `/api` to port 5000

## React concepts used (with where)
- **Functional components and props**: `Tag`, `Head`, `Table`, `Stats`, `Bars`, `Rows`
- **useState**: form fields, filters, selected view, complaint list (`Login`, `All`, `Submit`, `App`)
- **useEffect**: loads complaints and categories after login (`App`)
- **Controlled inputs**: `value` + `onChange` on every field
- **Conditional rendering**: login screen vs portal, student vs admin menu, empty-state messages
- **Lists and keys**: `.map()` with `key` for tables, options, nav buttons
- **View switching without a router**: the `VIEWS` object maps view names to components
- **Lifting state up**: `App` owns `cs`, `cats`, `toast` and passes `load`, `toast`, `go` to children

## Screens
- Admin: Dashboard, All Complaints (search/filter), Categories, Departments, Assign, Status Management, Feedback, Reports, Settings
- Student: Home, Submit Anonymous Complaint, My Complaints, Track Complaint, History, Feedback

## Procedure
```
cd client
npm install
npm run dev      # http://localhost:5173   (backend must be running on :5000)
npm run build    # production build in client/dist
```

## Result
A responsive React single-page application with role-based navigation connected to the Express API.
