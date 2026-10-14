# SponsVidya server

Express API that collects student verification documents (Aadhaar card, college registration form, income certificate), checks them, and reports every problem it finds.

## Run

```bash
cd server
npm install
# settings live in ../.env (project root) — see ../.env.example
npm run dev              # http://localhost:5000 (restarts on changes)
npm test                 # automated tests (in-memory, no database needed)
npm run test:mongo       # same tests against a throwaway database on the real cluster (set TEST_MONGO=1)
npm run seed-test-student   # creates student@test.com / Student@123 in MongoDB
```

Student accounts and login sessions are stored in **MongoDB** (database `MONGODB_DB`, default `sponsvidya`):

- `students` — name, email, phone, register number, department, year, CGPA, needs, and a **scrypt password hash** (never the password). Email and register number are unique.
- `sessions` — login sessions for students and the admin. Only a SHA-256 hash of each token is stored; expired sessions are deleted automatically.

The connection string is built from `MONGODB_USERNAME`, `MONGODB_PASSWORD`, `MONGODB_HOSTS` and `MONGODB_OPTIONS` (or set `MONGODB_URI`). The server refuses to start if it can't connect and says why.
```

Set or change the admin password:

```bash
npm run hash-password -- "new password"   # paste the printed line into .env, then restart
```

## Rules for documents

- One file per request, in a multipart form field named `document`
- PDF, JPG or PNG only — checked by the file's **actual content**, not just its name
- Must be **smaller than 5 MB** (requests over ~5 MB are refused before the body is read)
- Re-uploading replaces a pending or rejected document; a verified one can't be replaced

## Endpoints

Document types: `aadhaar`, `registration`, `income`.

| Method | Path | Who | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | anyone | Health check |
| POST | `/api/admin/login` | admin | `{ "username", "password" }` → `{ token, expiresAt }` (5 failed tries → 15 min block) |
| POST | `/api/admin/logout` | admin | Ends the session |
| POST | `/api/students/register` | anyone | Create a student account → session |
| POST | `/api/students/login` | anyone | `{ email, password }` → session (5 failed tries → 15 min block) |
| POST | `/api/students/logout` | student | Ends the session |
| GET / PATCH | `/api/students/me` | student | Own profile (PATCH: phone, department, year, cgpa, needs) |
| GET | `/api/students` | anyone | Sponsor directory — name, reg. no., dept, year, CGPA, needs, document statuses only |
| GET | `/api/admin/students` | admin | All students with contact details |
| POST | `/api/students/:regNo/documents/:type` | student (own reg. no.) | Upload a document (field `document`) |
| GET | `/api/students/:regNo/documents` | student (own reg. no.) | Status of all three documents |
| GET | `/api/admin/documents?status=&type=&regNo=` | admin | List submitted documents |
| GET | `/api/admin/documents/:id/file` | admin | View/download a document |
| PATCH | `/api/admin/documents/:id` | admin | `{ "status": "verified" }` or `{ "status": "rejected", "note": "reason…" }` |

Admin routes need `Authorization: Bearer <token>` from `/api/admin/login`. Sessions last `SESSION_HOURS` (default 8) and are cleared when the server restarts.

## Error responses

All errors look like `{ "ok": false, "error": { "code", "message", "issues"? } }`.

| HTTP | code | When |
| --- | --- | --- |
| 400 | `NO_FILE` | No file sent, or not multipart/form-data |
| 400 | `UNEXPECTED_FIELD` | File sent in a field other than `document` |
| 400 | `TOO_MANY_FILES` | More than one file |
| 400 | `INVALID_REG_NO` / `INVALID_DOCUMENT_TYPE` | Bad URL parameters |
| 400 | `MALFORMED_UPLOAD` | Upload cut off or broken |
| 409 | `ALREADY_VERIFIED` | Document is already verified |
| 413 | `FILE_TOO_LARGE` / `PAYLOAD_TOO_LARGE` | 5 MB or more |
| 422 | `INVALID_DOCUMENT` | File problems, listed in `issues` (below) |

`issues` codes: `EMPTY_FILE`, `FILE_TOO_LARGE`, `MISSING_EXTENSION`, `UNSUPPORTED_EXTENSION`, `UNSUPPORTED_CONTENT`, `EXTENSION_MISMATCH` (e.g. a PNG renamed to .pdf), `CORRUPT_PDF`, `ENCRYPTED_PDF` (password-protected), `CORRUPT_IMAGE`.

Example:

```bash
curl -F "document=@aadhaar.pdf" http://localhost:5000/api/students/RIT2024CS001/documents/aadhaar
```

## Storage

Everything is in MongoDB: document records in the `documents` collection, and the files themselves (Aadhaar cards, income certificates) in GridFS (`documentFiles.files` / `documentFiles.chunks`). The server keeps nothing on its own disk, so it can run on Vercel or any host.

## Deploying on Vercel

Frontend and backend deploy together as **one Vercel project** with Root Directory = the repo root (`./`). The root `vercel.json` builds `frontend/` and routes every `/api/*` request to `/api/index.js`, which runs this Express app as a serverless function. Because both share one domain, no `VITE_API_URL` or `CORS_ORIGIN` is needed. Set the same environment variables as `.env` (`MONGODB_*`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `SESSION_HOURS`) and allow `0.0.0.0/0` in Atlas → Network Access. Note: Vercel limits request bodies to 4.5 MB, so files between 4.5 and 5 MB are rejected there.
