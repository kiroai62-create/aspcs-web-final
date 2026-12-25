-- ASPCS backend schema (SQLite)
-- Mirrors the PostgreSQL schema documented in ADMIN_CREDENTIALS.md,
-- adapted to SQLite types (TEXT/INTEGER). IDs are UUID strings (TEXT).

CREATE TABLE IF NOT EXISTS admin_users (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    email         TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'EDITOR',
    avatar        TEXT,
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL,
    last_login    TEXT,
    is_active     INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS blog_posts (
    id              TEXT PRIMARY KEY,
    title           TEXT NOT NULL,
    slug            TEXT UNIQUE NOT NULL,
    excerpt         TEXT NOT NULL,
    content         TEXT NOT NULL,
    html_content    TEXT,
    category        TEXT NOT NULL,
    author_id       TEXT REFERENCES admin_users(id),
    cover_image     TEXT,
    tags            TEXT,              -- JSON-encoded string[]
    status          TEXT NOT NULL DEFAULT 'DRAFT',
    featured        INTEGER NOT NULL DEFAULT 0,
    views           INTEGER NOT NULL DEFAULT 0,
    reading_time    INTEGER,
    published_at    TEXT,
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL,
    seo_title       TEXT,
    seo_description TEXT,
    seo_keywords    TEXT               -- JSON-encoded string[]
);

CREATE INDEX IF NOT EXISTS idx_blog_slug         ON blog_posts(slug);
CREATE INDEX IF NOT EXISTS idx_blog_status       ON blog_posts(status);
CREATE INDEX IF NOT EXISTS idx_blog_category     ON blog_posts(category);
CREATE INDEX IF NOT EXISTS idx_blog_featured     ON blog_posts(featured);
CREATE INDEX IF NOT EXISTS idx_blog_published_at ON blog_posts(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_author       ON blog_posts(author_id);

CREATE TABLE IF NOT EXISTS admin_activity_logs (
    id            TEXT PRIMARY KEY,
    user_id       TEXT REFERENCES admin_users(id),
    action        TEXT,
    resource_type TEXT,
    resource_id   TEXT,
    ip_address    TEXT,
    user_agent    TEXT,
    created_at    TEXT NOT NULL
);
