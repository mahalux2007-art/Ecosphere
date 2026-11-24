# EcoSphere — Backend API

A production-minded Node.js/Express/MongoDB backend for **EcoSphere**, a
student-driven campus sustainability platform. This backend was built to sit
behind the existing EcoSphere React frontend (`/tmp/ecosphere` → `src/`)
**without changing that frontend in any way**. It is a fully standalone,
independently runnable API server living in this `server/` folder.

> The frontend currently runs entirely on local demo data (`localStorage` +
> in-memory services). This backend is a real, working API ready to be wired
> up, but no frontend file has been touched — wiring it up is a separate,
> deliberate step (see "Connecting the existing frontend" below).

---

## 1. Project overview

EcoSphere lets students:

- Report environmental issues (water, waste, energy, other) and track resolution.
- Share reusable items (books, electronics, stationery, clothing) with other students.
- Join community sustainability initiatives.
- Earn eco-points and achievements for verified activity.
- View sustainability analytics.
- Get AI-assisted report classification and sustainability advice.

Two roles exist: **student** (default, via public registration) and
**moderator** (never self-assignable — see Security).

## 2. Technology stack

Node.js · Express.js · MongoDB Atlas (via Mongoose) · JWT auth · bcryptjs ·
dotenv · cors · express-validator · Helmet · express-rate-limit · Multer +
Cloudinary (image uploads) · OpenAI API (AI features) · Jest + Supertest +
mongodb-memory-server (tests) · Nodemon (dev) · plain JavaScript ES Modules
(no TypeScript).

## 3. Folder structure

```
server/
  src/
    config/        db.js, cloudinary.js
    controllers/    one per resource (auth, report, listing, initiative, user, analytics, ai, upload)
    middleware/     auth, role, error, upload, rate limiters, validation
    models/         User, Report, Listing, Initiative, Activity
    routes/         one per resource, mounted under /api/*
    services/       aiService.js, pointsService.js
    utils/          generateToken.js, apiResponse.js
    app.js          Express app factory (no DB connection — testable in isolation)
    server.js       boots DB connection + HTTP server
  seed/seed.js      idempotent demo-data seeder
  tests/            Jest + Supertest integration tests
  postman_collection.json
  .env.example
```

## 4. Prerequisites

- Node.js 18+
- A MongoDB connection string (MongoDB Atlas, or any Mongo 6+/7+ instance)
- (Optional) A Cloudinary account, for image uploads
- (Optional) An OpenAI API key, for real AI classification/advice — the AI
  routes work without one, in a clearly labeled demo mode (see §12)

## 5. Installation

```bash
cd server
npm install
cp .env.example .env
# edit .env with your real MongoDB URI, JWT secret, etc.
```

## 6. Environment variables

See `.env.example` for the full, commented list. The essentials:

| Variable | Required | Notes |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB Atlas connection string |
| `JWT_SECRET` | yes | long random string, never commit it |
| `JWT_EXPIRES_IN` | no | default `7d` |
| `CLIENT_ORIGIN` | yes | frontend origin for CORS, default `http://localhost:5173` |
| `CLOUDINARY_*` | only for uploads | leave blank to disable image uploads (routes return 503) |
| `OPENAI_API_KEY` | only for real AI | leave blank to run AI routes in demo mode |

### MongoDB Atlas setup
1. Create a free cluster at cloud.mongodb.com.
2. Create a database user and note the username/password.
3. Network Access → allow your IP (or `0.0.0.0/0` for local dev only).
4. Copy the connection string into `MONGODB_URI`, replacing `<username>`,
   `<password>` and adding a database name, e.g. `/ecosphere`.

### Cloudinary setup
1. Create a free account at cloudinary.com.
2. Dashboard → copy Cloud name, API Key, API Secret into `.env`.

### OpenAI setup
1. Create an API key at platform.openai.com.
2. Put it in `OPENAI_API_KEY`. Without it, `/api/ai/*` routes still work but
   return `mode: "demo"` responses from a local, explicitly-labeled heuristic
   — they never pretend a real model was used (see §12).

## 7. Running the backend

```bash
npm run dev     # nodemon, auto-restart
npm start       # plain node
```

On success: `[server] EcoSphere API listening on port 5000 (development)`.
Health check: `GET http://localhost:5000/api/health`.

## 8. Running the frontend

The frontend is unchanged and still runs exactly as before:

```bash
cd ..                 # project root, not server/
npm install
npm run dev            # Vite dev server, usually http://localhost:5173
```

The two processes (frontend on 5173, backend on 5000) run side by side.
Nothing in the frontend currently calls the backend — see §15 for what
wiring them together would involve.

## 9. API endpoints

All responses use the envelope:
```json
{ "success": true, "message": "...", "data": { } }
{ "success": false, "message": "...", "errors": [ { "field": "...", "message": "..." } ] }
```

### Auth — `/api/auth`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/register` | – | Register (always role `student`) |
| POST | `/login` | – | Login, returns JWT |
| GET | `/me` | required | Current user |
| POST | `/logout` | required | See "Logout & JWT" below |

### Users — `/api/users`
| Method | Path | Auth |
|---|---|---|
| GET | `/me` | required |
| PATCH | `/me` | required (name, department, avatar only) |
| GET | `/me/activity` | required |
| GET | `/me/achievements` | required |
| GET | `/:id` | – (public profile only) |

### Reports — `/api/reports`
| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/` | required | category: Water\|Waste\|Energy\|Other |
| GET | `/` | – | `?page&limit&category&status&search&sort=newest\|mostUpvoted` |
| GET | `/:id` | – | |
| GET | `/my` | required | |
| PATCH | `/:id` | required, creator only | only while Submitted/Under Review |
| PATCH | `/:id/status` | required, moderator only | enforces status state machine |
| DELETE | `/:id` | required | owner (only if Submitted) or moderator |
| POST | `/:id/upvote` | required | toggles |

### Listings — `/api/listings`
| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/` | required | |
| GET | `/` | – | `?page&limit&category&condition&status&search` |
| GET | `/:id` | – | |
| GET | `/my` | required | |
| PATCH | `/:id` | required, owner only | only while Available |
| PATCH | `/:id/status` | required, owner only | Available→Reserved/Completed, etc. |
| DELETE | `/:id` | required | owner or moderator |
| POST | `/:id/interest` | required | toggles; owner cannot self-express interest |

### Initiatives — `/api/initiatives`
| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/` | required | |
| GET | `/` | – | `?page&limit&status&category` |
| GET | `/:id` | – | includes `participantCount` |
| PATCH | `/:id` | required, creator or moderator | |
| PATCH | `/:id/status` | required, creator or moderator | Upcoming→Active→Completed |
| POST | `/:id/join` | required | respects `maxParticipants` |
| DELETE | `/:id/join` | required | leave |

### Analytics — `/api/analytics` (public, read-only, no personal data)
`/overview`, `/reports-by-category`, `/monthly-reports?months=6`,
`/resolution-trends?months=6`, `/impact`.

### AI — `/api/ai` (auth required, rate-limited)
`POST /classify-report`, `POST /sustainability-advice` — see §12.

### Uploads — `/api/uploads`
`POST /image` (auth required, multipart field `image`) → `{ url }`.

Full request/response examples: **`postman_collection.json`** (import
directly into Postman) or the table above plus the controller source.

## 10. Eco-points & achievements

Centralized in `src/services/pointsService.js`:

| Activity | Points | When awarded |
|---|---|---|
| Submit a report | 5 | immediately on creation |
| Join an initiative | 5 | immediately on join |
| Initiative marked Completed | 20 | per participant, when a moderator/creator sets status to Completed (that status change *is* the verification step) |
| Resource reuse transaction | 15 | **intentionally not yet wired** — see "Known limitations" |

Every award is backed by an `Activity` document with a unique
`(user, dedupeKey)` index, so the exact same event can never pay out twice —
even under a retried request or a race between concurrent requests. Clients
cannot submit points or achievements directly; `ecoPoints` and `achievements`
are never read from request bodies anywhere in the API.

Achievements (`first_report`, `category_explorer`, `problem_solver`,
`community_builder`) are re-evaluated after relevant events and appended
to the user's `achievements` array the moment their criteria are met.

## 11. Analytics

All five endpoints use MongoDB aggregation pipelines
(`$group`, `$facet`, `$addFields`, date-based grouping, etc.) rather than
pulling documents into Node and computing in JS. `/api/analytics/impact`
deliberately reports only counted activity (reports, resolutions, initiative
participation, items reused) — it does **not** fabricate environmental
figures like water, energy or CO2 savings, since this project has no real
sensor or utility-billing integration to back such numbers.

## 12. AI features

`src/services/aiService.js` wraps the OpenAI API for two endpoints:
- `POST /api/ai/classify-report` — suggests Water/Waste/Energy/Other with a
  short explanation and (when the model provides one) a confidence score.
- `POST /api/ai/sustainability-advice` — short, safety-conscious, practical
  recommendations.

**When `OPENAI_API_KEY` is unset**, both endpoints still respond with
`200 OK`, but with `mode: "demo"` and `aiUsed: false`, using a small local
keyword heuristic that is clearly labeled as a demo fallback — never
presented as AI. **When the key is set but the OpenAI call fails** (bad key,
network error, quota, etc.), the API returns `502` and an honest error
message — it never fabricates a fake "AI" answer on failure. Both routes
require authentication and are rate-limited (10 requests/minute/IP by
default).

## 13. Image uploads

`POST /api/uploads/image` (Multer, memory storage → Cloudinary):
- Accepts one file in the multipart field `image`.
- Only `image/jpeg`, `image/png`, `image/webp` are accepted; anything else
  is rejected with `400`.
- Max size 5MB; oversized files are rejected with `400` (not a raw 500).
- Returns `{ url, publicId }` on success. The client then sends that `url`
  as `imageUrl` when creating/updating a report or listing — report/listing
  creation itself stays a plain JSON endpoint.
- If Cloudinary isn't configured, the route returns `503` rather than
  crashing or silently no-op'ing.

## 14. Response format & status codes

Standardized in `src/utils/apiResponse.js` and
`src/middleware/errorMiddleware.js`: `200/201` success, `400` validation,
`401` unauthenticated, `403` forbidden, `404` not found, `409` conflict
(duplicate email, invalid state transition, etc.), `429` rate-limited,
`500`/`502`/`503` server-side failures. Mongoose validation/cast errors and
duplicate-key errors are automatically normalized into this same shape.

## 15. Connecting the existing frontend

**This backend does not touch any frontend file.** The frontend's existing
demo services (`src/services/*.js` in the project root) already return
Promises and already read from `localStorage`-backed sample data — by
design, so that wiring in a real API later is a drop-in swap rather than a
rewrite. When you (or a future task) are ready to connect them:

1. Add a frontend `.env`: `VITE_API_URL=http://localhost:5000/api`.
2. Add a small `src/services/apiClient.js` that reads
   `import.meta.env.VITE_API_URL`, attaches `Authorization: Bearer <token>`
   from wherever the auth token is stored, and centralizes error handling.
3. Swap each demo service function's body (not its signature) to call the
   matching endpoint above, one file at a time, verifying the UI still works
   after each swap.
4. Never put `OPENAI_API_KEY`, `CLOUDINARY_API_SECRET` or `JWT_SECRET` in any
   Vite env var (`VITE_*` variables are bundled into client-side JS and are
   publicly visible) — those stay server-side only, exactly as in this
   backend's `.env`.

This is intentionally left as a distinct, explicit step rather than done
silently, since the brief for this task was the backend only, with the
frontend left completely untouched.

## 16. Seed data

```bash
npm run seed            # creates demo users + sample reports/listings/initiative
npm run seed:destroy    # removes everything the seed script created
```

Demo credentials (also in `.env.example`, override via `SEED_*` vars):

| Role | Email | Password |
|---|---|---|
| student | `asha.patel@stateu.edu` | `Student123!` |
| moderator | `moderator@stateu.edu` | `Moderator123!` |

The seed script is idempotent: if it finds the seed student already exists,
it skips seeding entirely rather than creating duplicates. Run
`npm run seed:destroy` first to reseed from a clean slate.

## 17. Testing

`tests/` contains Jest + Supertest integration tests covering: registration
(incl. rejecting a self-assigned moderator role and duplicate emails),
login, protected-route rejection/acceptance, report CRUD + status state
machine + authorization + upvote toggling + pagination/filtering, listing
CRUD + interest toggling + authorization, initiative join/leave + capacity
enforcement, and AI-route demo-mode fallback + input validation. Tests spin
up an **in-memory MongoDB** via `mongodb-memory-server`, so they don't touch
your real `MONGODB_URI` or require Atlas access.

```bash
npm test
```

> **Known limitation of this build environment:** this sandbox's network
> allowlist blocks the MongoDB binary download that `mongodb-memory-server`
> needs on first run (`fastdl.mongodb.org` is not reachable here, and there's
> no local `mongod` or Docker daemon to fall back to), so the full suite
> could not be executed inside this session. It **will run normally** on a
> regular machine or in CI, where that download succeeds once and is then
> cached. What *was* verified here: the app boots cleanly, every route file
> imports without error, and DB-independent behavior (health check, 404
> handling, auth-required rejection, input validation) was smoke-tested
> directly against the running Express app. Run `npm test` yourself after
> `npm install` to execute the full suite.

## 18. Deployment

1. Provision MongoDB Atlas (production cluster/tier) and set `MONGODB_URI`.
2. Set `NODE_ENV=production`, a strong random `JWT_SECRET`, and
   `CLIENT_ORIGIN` to your deployed frontend's real origin(s).
3. Set Cloudinary/OpenAI credentials if those features are enabled in prod.
4. Deploy (Render, Railway, Fly.io, a VPS with PM2, etc.) running
   `npm start`. Put the server behind HTTPS (most PaaS providers do this for
   you; otherwise terminate TLS at a reverse proxy).
5. Run `npm run seed` once against the production database only if you
   actually want demo data there (usually you don't, in real production).

## 19. Troubleshooting

- **`MONGODB_URI is not set`** — copy `.env.example` to `.env` and fill it in.
- **Mongo connection refused / auth failed** — check Atlas Network Access
  allows your IP, and the username/password/db name in the URI are correct.
- **CORS error in the browser** — `CLIENT_ORIGIN` in `.env` must exactly
  match the frontend's origin (scheme + host + port).
- **`401` on every request from the frontend** — confirm the client sends
  `Authorization: Bearer <token>` and that the token hasn't expired
  (`JWT_EXPIRES_IN`).
- **Image upload returns `503`** — Cloudinary env vars aren't set; uploads
  are optional and the rest of the API works without them.
- **AI routes always return `mode: "demo"`** — `OPENAI_API_KEY` isn't set;
  this is by design, not a bug.
- **`npm test` can't download a MongoDB binary** — see §17; this is a
  sandbox-specific restriction, not an issue with a normal machine/CI.

## 20. Known limitations / honest gaps

- **Resource-reuse points (15 pts) are defined but not auto-awarded.** The
  spec requires that activities needing verification aren't rewarded before
  verification happens, but a listing's `Completed` status is set unilaterally
  by its owner with no second-party confirmation. Rather than award points on
  an unverified, self-reported claim, this reward is left unwired pending a
  real verification step (e.g. the receiving student confirming the handoff).
  `POINT_RULES.LISTING_REUSE_COMPLETED` exists in `pointsService.js` for when
  that step is added.
- **Logout does not server-side revoke the JWT.** This API is stateless;
  `POST /api/auth/logout` tells the client to discard its token, but that
  token technically remains valid until it expires. True revocation would
  need a server-side token blocklist (e.g. Redis), which is out of scope here
  and noted directly in the `logout` controller.
- **No automated test run inside this build sandbox** — see §17.
