# EcoSphere

**Your Campus. Your Community. Your Impact.**

EcoSphere is a student-driven campus sustainability network. Students report environmental issues, join green initiatives, and earn eco-points for taking part, while moderators track reports through to resolution and the whole campus can see its collective impact.

It is a full-stack web application built for a college Full Stack Development project: a **React** frontend, an **Express REST API**, and a **MongoDB** database.

**Live demo:** https://ecosphere-seven-zeta.vercel.app/

---

## Features

- **Authentication**: register and log in with JWT-based sessions; passwords are hashed with bcrypt. Two roles: `student` and `moderator`.
- **Environmental reports**: submit issues by category (Water, Waste, Energy, Other) with a location and an optional photo, browse and filter reports, and upvote other students' reports.
- **Moderation workflow**: moderators review reports and move them through `Submitted` → `Under Review` → `In Progress` → `Resolved`, with optional moderator notes.
- **Community initiatives**: create, join, and leave campus green initiatives (`Upcoming`, `Active`, `Completed`).
- **Eco-points and achievements**: points are awarded for participation, and achievements unlock as milestones are reached.
- **Analytics dashboards**: category breakdown, monthly reports, resolution trends, and overall campus impact.
- **AI-assisted category suggestion**: suggests a category as you describe an issue. Uses OpenAI when an API key is configured and falls back to a clearly labeled keyword-based demo mode otherwise.
- **Resource listings (API)**: the backend supports sharing items for reuse (`Free` / `Exchange`) with an interest toggle. The frontend page for this is planned.

### Eco-points

| Action | Points |
|---|---|
| Submit a report | 5 |
| Join an initiative | 5 |
| Initiative completed | 20 |
| Resource reuse completed | 15 |

Each award is protected by a unique per-user key in the database, so retries or double-clicks can never award the same points twice.

### Achievements

| Achievement | How to earn it |
|---|---|
| First Report | Submit your first report |
| Category Explorer | Report issues across 3 or more categories |
| Problem Solver | Have 5 of your reports marked Resolved |
| Community Builder | Join 5 initiatives |

---

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, React Router, Recharts, Lucide React |
| Backend | Node.js (18+), Express 4, Mongoose |
| Database | MongoDB (Atlas) |
| Auth and security | JWT, bcryptjs, Helmet, CORS, express-rate-limit, express-mongo-sanitize, express-validator |
| Uploads | Multer + Cloudinary |
| AI | OpenAI API (optional, with a demo fallback) |
| Testing | Jest, Supertest, mongodb-memory-server |
| Hosting | Frontend on Vercel |

### Architecture

```
React (Vite) frontend  ──HTTP/JSON──▶  Express REST API  ──Mongoose──▶  MongoDB
      (Vercel)                       (JWT auth, validation,             (Atlas)
                                      rate limiting, Cloudinary,
                                      OpenAI)
```

---

## Project structure

```
Ecosphere/
├── src/                      # Frontend (React)
│   ├── pages/                # Landing, Login, Register, Dashboard, Reports,
│   │                         # ReportNew, Initiatives, Profile, Admin
│   ├── components/           # Reusable UI components
│   ├── layouts/              # App layouts
│   ├── services/             # API client and per-resource service modules
│   ├── hooks/ utils/ data/
│   ├── App.jsx               # Routes
│   └── main.jsx
├── server/                   # Backend (Express API)
│   ├── src/
│   │   ├── config/           # Database and Cloudinary setup
│   │   ├── models/           # User, Report, Initiative, Listing, Activity
│   │   ├── controllers/      # Request handlers
│   │   ├── routes/           # Route definitions
│   │   ├── middleware/       # Auth, roles, validation, rate limits, uploads, errors
│   │   ├── services/         # Points/achievements and AI services
│   │   ├── app.js
│   │   └── server.js
│   ├── seed/                 # Demo data seeder
│   ├── tests/                # Jest + Supertest API tests
│   └── postman_collection.json
├── .env.example              # Frontend environment variables
├── server/.env.example       # Backend environment variables
└── package.json
```

---

## Getting started

### Prerequisites

- Node.js 18 or newer
- A MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works)
- Optional: a Cloudinary account (image uploads) and an OpenAI API key (AI suggestions)

### 1. Clone the repository

```bash
git clone https://github.com/mahalux2007-art/Ecosphere.git
cd Ecosphere
```

### 2. Set up the backend

```bash
cd server
npm install
cp .env.example .env      # then edit .env with your values
npm run seed              # load demo users, reports, and initiatives
npm run dev               # starts the API at http://localhost:5000
```

### 3. Set up the frontend

In a second terminal, from the project root:

```bash
npm install
cp .env.example .env      # defaults to http://localhost:5000/api
npm run dev               # starts the app at http://localhost:5173
```

To create a production build of the frontend:

```bash
npm run build
npm run preview
```

---

## Environment variables

### Frontend (`.env` in the project root)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Base URL of the backend API, e.g. `http://localhost:5000/api` |

Only variables prefixed with `VITE_` are exposed to the browser, so never put secrets here.

### Backend (`server/.env`)

| Variable | Description |
|---|---|
| `NODE_ENV` | `development` or `production` |
| `PORT` | Port for the API (default `5000`) |
| `CLIENT_ORIGIN` | Frontend origin allowed by CORS (comma-separate multiple origins) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image upload credentials |
| `OPENAI_API_KEY` | Optional. Leave blank to run AI routes in demo mode |
| `OPENAI_MODEL` | Model name (default `gpt-4o-mini`) |
| `SEED_*` | Credentials for the demo accounts created by the seed script |

---

## Demo accounts

Created by `npm run seed` (in `server/`). The login page also has a **Continue with demo account** button.

| Role | Email | Password |
|---|---|---|
| Student | `asha.patel@stateu.edu` | `Student123!` |
| Moderator | `moderator@stateu.edu` | `Moderator123!` |

Log in as the moderator to open the **Admin** dashboard and update report statuses.

To remove all seeded data: `npm run seed:destroy` (in `server/`).

---

## API overview

Base path: `/api`

| Resource | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` |
| Users | `GET /users/me`, `PATCH /users/me`, `GET /users/me/activity`, `GET /users/me/achievements`, `GET /users/:id` |
| Reports | `GET /reports`, `POST /reports`, `GET /reports/my`, `GET /reports/:id`, `PATCH /reports/:id`, `PATCH /reports/:id/status` (moderator), `DELETE /reports/:id`, `POST /reports/:id/upvote` |
| Initiatives | `GET /initiatives`, `POST /initiatives`, `GET /initiatives/:id`, `PATCH /initiatives/:id`, `POST /initiatives/:id/join`, `DELETE /initiatives/:id/join` |
| Listings | `GET /listings`, `POST /listings`, `GET /listings/my`, `GET /listings/:id`, `PATCH /listings/:id`, `DELETE /listings/:id`, `POST /listings/:id/interest` |
| Analytics | `GET /analytics/overview`, `/reports-by-category`, `/monthly-reports`, `/resolution-trends`, `/impact` |
| AI | Category classification and sustainability advice |
| Uploads | `POST /uploads/image` |

A ready-made [Postman collection](server/postman_collection.json) is included in `server/`.

---

## Database design

| Collection | Key fields |
|---|---|
| **User** | name, email (unique), password (hashed), role, department, ecoPoints, achievements |
| **Report** | title, description, category, location, imageUrl, status, moderatorNotes, resolvedAt, createdBy, upvotes |
| **Initiative** | title, description, location, eventDate, maxParticipants, status, createdBy, participants |
| **Listing** | title, description, category, condition, listingType, status, owner, interestedUsers |
| **Activity** | user, type, description, pointsAwarded, dedupeKey, related item |

Relationships: a User creates many Reports, Initiatives, and Listings; Users upvote Reports, join Initiatives, and show interest in Listings (many-to-many, stored as arrays of user IDs); every point-earning action is logged as an Activity.

---

## Security

- Passwords hashed with bcrypt; sessions use signed JWTs
- Role-based access control (moderator-only routes)
- Input validation with express-validator and NoSQL injection protection with express-mongo-sanitize
- Rate limiting on authentication routes
- Secure HTTP headers via Helmet and a restricted CORS origin

---

## Testing

The backend has automated API tests (auth, reports, initiatives, listings, AI) that run against an in-memory MongoDB:

```bash
cd server
npm test
```

---

## Deployment

- **Frontend (Vercel):** set `VITE_API_URL` to your deployed backend URL (ending in `/api`) in the project's environment variables, then redeploy.
- **Backend:** deploy `server/` to any Node host (Render, Railway, etc.), set the variables from `server/.env.example`, and set `CLIENT_ORIGIN` to your Vercel URL so CORS allows the frontend.

---

## Future scope

- Frontend page for resource listings (the API is already in place)
- Notifications for report status changes
- Real-time updates
- Mobile app

---

## Team
Bhoomika Bharadwaj
Chandana DV
Deepak G
K Mahalakshmi
<!-- Add team member names and roles here -->

## License

Developed as an academic project.
