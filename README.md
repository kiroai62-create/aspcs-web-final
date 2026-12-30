# ASPCS Website

Website and admin panel for **Acharya Shree Sudarshan Patna Central School**.

| Folder | What it is | Stack |
|---|---|---|
| `aspcs-web-main/` | Public website + admin panel (`/admin`) | Next.js 16, React 19, Tailwind |
| `aspcs-web-main-backend/` | REST API, database, file uploads, PDF reports | Node 22, Express, SQLite |

**Hosting anywhere (VPS with Docker or PM2, Render, Fly.io, Railway...): see [SETUP_GUIDE.md](SETUP_GUIDE.md).**
Quick start on any server with Docker: `cp .env.example .env`, fill it in, then `docker compose up -d --build`.

The browser only talks to the Next.js app. Next.js forwards `/api/v1/*` and `/uploads/*`
to the backend, so there is no CORS setup and the backend address never ends up in client code.

---

## Deploy on Railway

You create **two services from this same GitHub repo**: one for the backend, one for the frontend.
Each folder has a `railway.json`, so build/start commands and health checks are already configured.

### 1. Backend service

1. Railway → **New Project → Deploy from GitHub repo** → pick this repo.
2. Service **Settings → Root Directory** = `aspcs-web-main-backend`. Rename the service to `backend`.
3. **Add a Volume** (right-click the service → *Attach Volume*), mount path **`/data`**.
   The database, uploaded images/PDFs and generated report cards live here. Without a volume they are wiped on every deploy.
4. **Variables**:

   | Variable | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DATA_DIR` | `/data` |
   | `JWT_SECRET` | random 64-char string (see below) |
   | `JWT_REFRESH_SECRET` | a *different* random 64-char string |
   | `SEED_ADMIN_EMAIL` | the Super Admin login email, e.g. `admin@aspcspatna.ac.in` |
   | `SEED_ADMIN_PASSWORD` | the Super Admin password (10+ characters) |
   | `ALLOWED_ORIGINS` | your website URL, e.g. `https://aspcspatna.ac.in` |

   Generate secrets with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

   The backend refuses to start in production with weak/missing JWT secrets, or without
   `SEED_ADMIN_PASSWORD` on the very first start.

5. Deploy. The health check is `GET /health`.

### 2. Frontend service

1. In the same project: **New → GitHub Repo** → same repo.
2. **Settings → Root Directory** = `aspcs-web-main`.
3. **Variables**:

   | Variable | Value |
   |---|---|
   | `BACKEND_URL` | `http://${{backend.RAILWAY_PRIVATE_DOMAIN}}:${{backend.PORT}}` |
   | `NEXT_PUBLIC_APP_URL` | public site URL, e.g. `https://aspcspatna.ac.in` |

   `BACKEND_URL` uses Railway private networking (fast, not exposed). You can also paste the backend's
   public `https://…up.railway.app` URL instead. It is read at runtime, so changing it only needs a restart/redeploy.
   Check it by opening `https://<your-site>/api/v1/health`: it must show `{"status":"ok"}`.
   If the backend service has no `PORT` variable, add `PORT=8080` to the backend.

4. **Settings → Networking → Generate Domain** (or add your custom domain) on the frontend only.
   The backend does not need a public domain.

### 3. First login

Open `https://<your-site>/admin/login` and sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.

- On a production first start, the two demo accounts (`office@…`, `editor@…`) are created **disabled**,
  because their passwords are public in this repo. Reset their passwords and enable them in
  **User Management**, or delete them.
- Demo blog posts are seeded so the blog is not empty. Edit or delete them from **Blog**,
  or set `SEED_DEMO_CONTENT=false` before the first start to skip them.

### Optional integrations (backend variables)

| Feature | Variables | Without them |
|---|---|---|
| Email progress reports to parents | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | PDFs are still generated and downloadable; email attempts are logged as failed |
| WhatsApp notifications | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` (Meta WhatsApp Cloud API) | logged as failed |
| AI chatbot + AI report remarks | `GEMINI_API_KEY` (optional `GEMINI_MODEL`) | chatbot answers from a built-in FAQ; remarks use templates |

**Admin → Settings → System Status** shows which of these are active.

### Backups

Everything is in the volume at `/data` (`aspcs.db`, `uploads/`, `reports/`). Use Railway volume backups,
or download the folder periodically.

---

## Local development

```bash
# Terminal 1 - backend (http://localhost:4000)
cd aspcs-web-main-backend
cp .env.example .env
npm install
npm run dev

# Terminal 2 - frontend (http://localhost:3000)
cd aspcs-web-main
cp .env.example .env.local
npm install
npm run dev
```

Local default Super Admin: `admin@aspcs.patna.ac.in` / `ASPCS@2024#Admin` (from `.env.example`).
`npm run seed` in the backend deletes and recreates the local database.

---

## Admin panel modules

| Module | Who | What it does |
|---|---|---|
| Dashboard | staff | Live counts: students, teachers, notices, pending TC/admissions, fee collections, new messages |
| Students | staff | Enrol/edit students, search, class filter, bulk **CSV/XLSX import** with a downloadable template |
| Teachers / Class Teachers | staff / admins | Staff records and class-teacher assignments per academic year |
| Fees | staff | Record payments, auto receipt numbers, **printable receipts**, today/month collections |
| Notices, Events, Gallery, Careers, Blog | staff | Website content with publish/unpublish; job applications from the Careers page |
| Admissions, Messages, TC Requests | staff | Submissions from the website's Admissions, Contact and TC forms; issuing a TC makes it verifiable on the home page |
| Media | staff | Upload and reuse images |
| Progress Reports | admins + teachers | Reporting cycles, marks/ratings/attendance grid, AI or template remarks, PDF report cards, email/WhatsApp to parents, delivery logs and analytics |
| User Management | admins | Accounts, roles (Super Admin, Admin, Editor, Teacher), enable/disable, password reset |

Teachers only see Progress Reports and can only work on classes they are class teacher of.

## Security notes

- Passwords hashed with bcrypt; short-lived JWT access tokens with automatic refresh.
- Rate limits on login, public forms, chatbot and TC verification.
- Blog HTML is sanitised server-side; uploads are checked by file signature (SVG is rejected).
- `helmet` security headers on the API; HSTS, `nosniff` and frame protection on the site; `/admin` is `noindex`.
