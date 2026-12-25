# ASPCS Backend

A real, persistent backend for the ASPCS school website — Node.js + TypeScript +
Express + SQLite (via `better-sqlite3`). No external database server, no Docker:
the SQLite file is created automatically on first run, so the whole thing works
immediately after `npm install && npm run dev`.

This replaces the mock data in the frontend (`src/lib/mockBlogData.ts`,
`src/lib/mockAuth.ts`) as the primary data source for the blog feature and the
admin panel's authentication.

---

## 1. Quick start

```bash
cd backend
cp .env.example .env     # edit JWT secrets etc. if you want, defaults work for local dev
npm install
npm run dev               # starts on http://localhost:4000 with ts-node-dev (auto-reload)
```

On the very first start, the server notices `data/aspcs.db` doesn't exist yet,
creates the schema, and seeds:

- 3 demo admin users (bcrypt-hashed passwords — see [Demo credentials](#3-demo-credentials))
- 6 original demo blog posts (same content as the old `mockBlogData.ts`, 5 `PUBLISHED` + 1 `DRAFT`)
- 10 additional demo blog posts (`src/db/additionalBlogSeed.ts`), covering all 8 blog
  categories: 7 `PUBLISHED` (3 featured) + 2 `DRAFT` + 1 `ARCHIVED` — **16 blog posts
  in total** (12 `PUBLISHED`, 3 `DRAFT`, 1 `ARCHIVED`). The additional posts are
  (re-)seeded on every server start, idempotently (checked by slug), so they are
  also added automatically to a pre-existing `data/aspcs.db` from an older run.

Subsequent restarts reuse the existing `data/aspcs.db` file as-is (your edits
through the admin panel persist). To wipe and reseed from scratch:

```bash
npm run seed
```

Production build:

```bash
npm run build   # tsc -> dist/
npm start        # node dist/index.js
```

---

## 2. Environment variables (`.env`)

| Variable              | Default                          | Purpose                                             |
|------------------------|-----------------------------------|------------------------------------------------------|
| `PORT`                 | `4000`                            | HTTP port                                             |
| `NODE_ENV`              | `development`                     | `development` \| `production`                        |
| `DB_PATH`               | `./data/aspcs.db`                  | SQLite file location (created automatically)          |
| `JWT_SECRET`            | *(dev fallback, change in prod)*   | Signs access tokens                                    |
| `JWT_REFRESH_SECRET`    | *(dev fallback, change in prod)*   | Signs refresh tokens                                    |
| `JWT_EXPIRY`            | `15m`                              | Access token lifetime                                   |
| `JWT_REFRESH_EXPIRY`    | `7d`                                | Refresh token lifetime                                  |
| `ALLOWED_ORIGINS`       | `http://localhost:3000`            | Comma-separated CORS allow-list                         |
| `PUBLIC_BASE_URL`       | `http://localhost:4000`            | Used to build absolute URLs for uploaded files           |
| `UPLOAD_DIR`            | `./uploads`                        | Where uploaded files are written on disk                 |

---

## 3. Demo credentials

Same accounts documented in the frontend's `ADMIN_CREDENTIALS.md`, now backed by
real bcrypt-hashed rows in `admin_users`:

| Role          | Email                          | Password            |
|----------------|---------------------------------|----------------------|
| `SUPER_ADMIN`  | `admin@aspcs.patna.ac.in`        | `ASPCS@2024#Admin`   |
| `ADMIN`        | `office@aspcs.patna.ac.in`       | `Office@ASPCS2024`   |
| `EDITOR`       | `editor@aspcs.patna.ac.in`       | `Editor@ASPCS2024`   |

```bash
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@aspcs.patna.ac.in","password":"ASPCS@2024#Admin"}'
```

---

## 4. What's fully implemented vs stubbed

### ✅ Fully real (persisted in SQLite, validated, tested)

- **Auth**: login (bcrypt + JWT), logout, `GET /auth/me`, refresh.
- **Blog admin CRUD**: list (paginated/filterable/searchable), create, read,
  full update, partial update (publish/unpublish), delete. Slugs are
  auto-deduplicated on create and conflict-checked on update. `readingTime` is
  computed server-side from word count (~200 wpm). `publishedAt` is set the
  first time a post transitions to `PUBLISHED`.
- **Blog public API**: published-only list, featured, latest, by-category,
  search, by-slug, and a view-count increment endpoint.
- **File uploads**: `POST /upload` (multipart, field name `file`) stores to
  local disk under `uploads/` and serves it back at `/uploads/<filename>`.
  This **replaces the Cloudinary integration** referenced in the older docs —
  local disk storage keeps the whole project dependency-free and "just
  works" without any third-party account. See [Note on uploads](#6-note-on-uploads-replacing-cloudinary).

### 🧱 Stubbed (empty-but-correctly-shaped responses, not yet backed by data)

`notices`, `events`, `gallery`, `careers` — the frontend's `src/lib/publicApi.ts`
calls their `*/public*` endpoints, so each one exists and returns the exact
response shape the frontend expects (`ApiResponse<Page<T>>` or
`ApiResponse<T[]>`), just with empty data. This means the public site renders
its normal "nothing here yet" empty states instead of crashing or silently
falling back to mock data. **No admin CRUD exists yet for these domains** —
building that out was explicitly deprioritized in favor of a complete blog
implementation. Adding them later is mechanical: copy the pattern in
`src/controllers/blog.controller.ts` + a new SQLite table per domain.

User management (`/admin/users` in the frontend) and the various other admin
pages (students, teachers, fees, progress reports, admissions, etc.) are
**not implemented at all** in this backend — they were out of scope for this
pass, which focused on the blog feature end-to-end.

---

## 5. API reference

All responses follow:
```ts
ApiResponse<T> = { data: T, message: string, success: boolean, timestamp: string }
PaginatedResponse<T> = { content: T[], totalElements, totalPages, page, size, first, last }
```

### Auth

| Method | Path                     | Auth | Body                          | Notes |
|--------|--------------------------|------|--------------------------------|-------|
| POST   | `/api/v1/auth/login`      | –    | `{ email, password }`           | Returns `{ user, tokens: { accessToken, refreshToken, expiresIn } }` |
| POST   | `/api/v1/auth/logout`     | –    | –                                | Stateless; always succeeds |
| POST   | `/api/v1/auth/refresh`    | –    | `{ refreshToken }`               | Issues a new access+refresh token pair |
| GET    | `/api/v1/auth/me`         | ✅    | –                                 | Returns the authenticated user |

**Example — login:**
```bash
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"editor@aspcs.patna.ac.in","password":"Editor@ASPCS2024"}'
```
```json
{
  "data": {
    "user": { "id": "...", "name": "Content Editor", "email": "editor@aspcs.patna.ac.in", "role": "EDITOR", "createdAt": "..." },
    "tokens": { "accessToken": "eyJ...", "refreshToken": "eyJ...", "expiresIn": 900 }
  },
  "message": "Login successful",
  "success": true,
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

### Blog — admin (protected, `Authorization: Bearer <accessToken>`)

| Method | Path                    | Body / Query                                             |
|--------|--------------------------|-------------------------------------------------------------|
| GET    | `/api/v1/blog`             | `?page=&size=&sort=createdAt,desc&status=&category=&search=` |
| POST   | `/api/v1/blog`             | `{ title, slug?, excerpt, content, category, coverImage?, tags?, status?, featured?, seoTitle?, seoDescription?, seoKeywords? }` |
| GET    | `/api/v1/blog/:id`          | –                                                              |
| PUT    | `/api/v1/blog/:id`          | same shape as POST (full replace)                             |
| PATCH  | `/api/v1/blog/:id`          | any subset, e.g. `{ "status": "PUBLISHED" }`                   |
| DELETE | `/api/v1/blog/:id`          | –                                                              |

**Example — create:**
```bash
curl -X POST http://localhost:4000/api/v1/blog \
  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"title":"Test Post","excerpt":"Hello","content":"<p>Hello world</p>","category":"SCHOOL_NEWS"}'
```

**Example — publish/unpublish (what the admin UI's eye icon calls):**
```bash
curl -X PATCH http://localhost:4000/api/v1/blog/<id> \
  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"status":"PUBLISHED"}'
```

### Blog — public (no auth)

| Method | Path                                              | Notes |
|--------|-----------------------------------------------------|-------|
| GET    | `/api/v1/blog/public?page=&size=`                     | Published posts only, paginated |
| GET    | `/api/v1/blog/public/featured`                         | Published + featured, array |
| GET    | `/api/v1/blog/public/latest?limit=5`                    | Most recently published, array |
| GET    | `/api/v1/blog/public/category/:category?page=&size=`    | Filtered + paginated |
| GET    | `/api/v1/blog/public/search?q=&page=&size=`              | Title/excerpt/content substring match |
| GET    | `/api/v1/blog/public/slug/:slug`                          | Single post (404 if not published) |
| POST   | `/api/v1/blog/public/slug/:slug/view`                      | Increments the view counter; returns `{ views }` |

### Uploads (protected)

| Method | Path                | Body                              | Response               |
|--------|----------------------|-------------------------------------|---------------------------|
| POST   | `/api/v1/upload`       | `multipart/form-data`, field `file`  | `{ data: { url } }` (absolute URL) |

Accepted types: `image/jpeg`, `image/png`, `image/webp`, `image/gif`,
`image/svg+xml`, `application/pdf`. Max size 10MB.

### Stubbed domains (public only, empty data)

```
GET /api/v1/notices/public?page=&size=        GET /api/v1/notices/public/latest
GET /api/v1/events/public?page=&size=         GET /api/v1/events/public/highlights
GET /api/v1/events/public/upcoming
GET /api/v1/gallery/public?page=&size=        GET /api/v1/gallery/public/:albumId/images
GET /api/v1/careers/jobs?page=&size=          GET /api/v1/careers/jobs/:id   (always 404 — no data yet)
```

---

## 6. Note on uploads (replacing Cloudinary)

The original docs (`ADMIN_CREDENTIALS.md`, `.env.example`) referenced
Cloudinary for image hosting. This backend uses **local disk storage**
(`multer` writing into `backend/uploads/`, served statically at
`/uploads/<file>`) instead. This is a deliberate simplification so the
project has zero required third-party accounts and "just works" locally —
swapping in Cloudinary/S3 later only requires changing
`src/routes/upload.routes.ts` to upload to the external service and return
its URL instead of a local one; the response shape (`{ data: { url } }`)
would stay the same.

---

## 7. Project structure

```
backend/
├── src/
│   ├── index.ts              # entry point
│   ├── app.ts                # Express app wiring (CORS, routes, error handling)
│   ├── db/
│   │   ├── index.ts            # SQLite connection + first-run migrate/seed
│   │   ├── schema.sql           # table definitions
│   │   ├── seed.ts              # demo admins + demo blog posts
│   │   ├── runSeed.ts            # `npm run seed` — force a clean reseed
│   │   └── blogMapper.ts          # DB row -> frontend-shaped JSON
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── blog.controller.ts        # admin CRUD
│   │   └── blogPublic.controller.ts   # public reads
│   ├── routes/                        # one file per domain
│   ├── middleware/
│   │   ├── auth.ts                    # requireAuth / requireRole
│   │   └── errorHandler.ts             # ApiError, asyncHandler, 404/500 handlers
│   ├── utils/
│   │   ├── jwt.ts, slug.ts, readingTime.ts, response.ts
│   └── types/index.ts                  # DTO shapes (documentation)
├── uploads/                              # uploaded files land here (gitignored)
├── data/                                  # aspcs.db lives here (gitignored, auto-created)
├── package.json / tsconfig.json / .env.example
```

---

## 8. Role-based access

Every protected route currently just requires **any valid JWT** — role is
decoded and attached to `req.user.role` but not yet enforced per-route,
per the task's "keep simple for now" guidance. `requireRole(...roles)` in
`src/middleware/auth.ts` is ready to drop onto any route
(e.g. `requireRole("SUPER_ADMIN", "ADMIN")` for a future user-management
endpoint) when stricter gating is needed.
