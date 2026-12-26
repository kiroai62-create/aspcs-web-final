# ASPCS Backend

Express + TypeScript + SQLite (`better-sqlite3`) API for the ASPCS website and admin panel.
See the [root README](../README.md) for deployment on Railway and the module overview.

```bash
cp .env.example .env
npm install
npm run dev        # http://localhost:4000, auto-reload
npm run build      # compile to dist/
npm start          # node dist/index.js
npm run seed       # delete and recreate the local database
```

## Data

Everything persistent lives in `DATA_DIR` (default `./data`):

- `aspcs.db` - SQLite database (WAL mode). Tables are created and migrated automatically on start.
- `uploads/` - uploaded images and PDFs, served at `/uploads/<file>`.
- `reports/` - generated progress-report PDFs.

## API

All routes are under `/api/v1`. Responses use `{ data, message, success, timestamp }`;
lists return a page: `{ content, totalElements, totalPages, page, size, first, last }`.
Protected routes need `Authorization: Bearer <accessToken>`.

| Area | Public endpoints | Admin endpoints |
|---|---|---|
| Auth | `POST /auth/login`, `POST /auth/refresh` | `GET/PUT /auth/me`, `POST /auth/change-password`, `/auth/users` CRUD + `reset-password` |
| Blog | `/blog/public` (`?page&size&category&q&exclude`), `/featured`, `/latest`, `/categories`, `/slug/:slug`, `POST /slug/:slug/view` | `/blog` CRUD |
| Notices | `/notices/public`, `/notices/public/latest` | `/notices` CRUD, `PATCH /:id/publish` |
| Events | `/events/public`, `/highlights`, `/upcoming` | `/events` CRUD |
| Gallery | `/gallery/public`, `/gallery/public/:id/images` | `/gallery` CRUD, images, `PATCH /:id/publish` |
| Careers | `/careers/jobs`, `/careers/jobs/:id`, `POST /careers/jobs/:id/apply` | `/careers/admin/jobs`, `/careers/admin/applications` |
| Admissions | `POST /admissions/inquiries` | `/admissions`, `/admissions/stats`, `PATCH /:id/status` |
| TC | `POST /tc/request`, `GET /tc/verify?tcNumber&dateOfBirth` | `/tc`, `/tc/stats`, `PATCH /:id/status` |
| Contact | `POST /contact` | `/contact`, `PATCH /:id/status` |
| Chat | `POST /chat` | - |
| Students | - | `/students` CRUD, `/stats`, `POST /import`, `GET /import/template` |
| Teachers | - | `/teachers` CRUD, `/stats`, `/class-teachers` |
| Fees | - | `/fees/categories`, `/fees/payments`, `/fees/dashboard` |
| Progress reports | - | `/progress-reports/cycles`, `/assessments/grid`, `/assessments/bulk-save`, `/assessments/cycle-stats`, `/ai-remarks/generate`, `/dispatch/bulk`, `/reports/:id/download`, `/communication-logs`, `/channels` |
| Uploads | - | `POST /upload`, `POST /upload/image`, `GET /upload/media`, `DELETE /upload/media/:id` |

Roles: `SUPER_ADMIN`, `ADMIN`, `EDITOR` (website + office data), `TEACHER` (progress reports for own classes).
