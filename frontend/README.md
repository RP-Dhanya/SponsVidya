# SponsVidya — frontend

React + Vite + Tailwind CSS app with student, sponsor and admin portals.

## Run (with the server)

Start both, in two terminals:

```bash
cd server && npm run dev      # API on http://localhost:5000
cd frontend && npm run dev    # app on http://localhost:5173
```

Vite forwards every `/api` request to the server (see `vite.config.js`). To point at a server elsewhere, set `VITE_API_URL` (e.g. `https://api.example.com/api`) or `API_TARGET` for the dev proxy.

## What talks to the server

- **Admin login** — checked by the server (`server/.env`)
- **Student document uploads** — sent to the server, which validates them and lists any problems
- **Verification status** — every portal reads it from the server (refreshes every 20 s and on window focus)
- **Admin review** — approve/reject and view documents through the server

Student/sponsor accounts, needs and sponsor enrollments are still stored in the browser (`localStorage`) until the database is added.

## Test accounts

| Role | Login | Password |
| --- | --- | --- |
| Student | student@test.com | Student@123 |
| Sponsor | sponsor@test.com | Sponsor@123 |
| Admin | admin | RIT.admin#2026 |

Disable them in `src/data/testAccounts.js` before launch.
