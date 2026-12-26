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

-- ─── School content ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notices (
    id           TEXT PRIMARY KEY,
    title        TEXT NOT NULL,
    description  TEXT,
    category     TEXT NOT NULL DEFAULT 'GENERAL',
    pdf_url      TEXT,
    image_url    TEXT,
    important    INTEGER NOT NULL DEFAULT 0,
    published    INTEGER NOT NULL DEFAULT 0,
    published_at TEXT,
    expires_at   TEXT,
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notices_published ON notices(published, created_at DESC);

CREATE TABLE IF NOT EXISTS events (
    id          TEXT PRIMARY KEY,
    title       TEXT NOT NULL,
    description TEXT,
    start_date  TEXT NOT NULL,
    end_date    TEXT,
    venue       TEXT,
    image_url   TEXT,
    highlight   INTEGER NOT NULL DEFAULT 0,
    category    TEXT NOT NULL DEFAULT 'ACADEMIC',
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_start ON events(start_date);

CREATE TABLE IF NOT EXISTS gallery_albums (
    id              TEXT PRIMARY KEY,
    title           TEXT NOT NULL,
    description     TEXT,
    category        TEXT NOT NULL DEFAULT 'EVENTS',
    cover_image_url TEXT,
    published       INTEGER NOT NULL DEFAULT 0,
    event_date      TEXT,
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS gallery_images (
    id            TEXT PRIMARY KEY,
    album_id      TEXT NOT NULL REFERENCES gallery_albums(id) ON DELETE CASCADE,
    url           TEXT NOT NULL,
    caption       TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at    TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_gallery_images_album ON gallery_images(album_id, display_order);

CREATE TABLE IF NOT EXISTS jobs (
    id            TEXT PRIMARY KEY,
    title         TEXT NOT NULL,
    department    TEXT NOT NULL,
    type          TEXT NOT NULL DEFAULT 'FULL_TIME',
    description   TEXT NOT NULL,
    requirements  TEXT,
    experience    TEXT,
    qualification TEXT,
    salary        TEXT,
    last_date     TEXT,
    vacancies     INTEGER NOT NULL DEFAULT 1,
    active        INTEGER NOT NULL DEFAULT 1,
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS job_applications (
    id            TEXT PRIMARY KEY,
    job_id        TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL,
    phone         TEXT,
    qualification TEXT,
    experience    TEXT,
    cover_letter  TEXT,
    resume_url    TEXT,
    status        TEXT NOT NULL DEFAULT 'PENDING',
    applied_at    TEXT NOT NULL
);

-- ─── Admissions / TC / Contact ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admission_inquiries (
    id              TEXT PRIMARY KEY,
    student_name    TEXT NOT NULL,
    date_of_birth   TEXT,
    grade_applying  TEXT NOT NULL,
    parent_name     TEXT NOT NULL,
    parent_email    TEXT,
    parent_phone    TEXT NOT NULL,
    address         TEXT,
    previous_school TEXT,
    message         TEXT,
    status          TEXT NOT NULL DEFAULT 'PENDING',
    admin_notes     TEXT,
    submitted_at    TEXT NOT NULL,
    updated_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tc_requests (
    id              TEXT PRIMARY KEY,
    admission_no    TEXT NOT NULL,
    student_name    TEXT NOT NULL,
    class_studying  TEXT,
    date_of_birth   TEXT,
    reason          TEXT,
    applicant_name  TEXT NOT NULL,
    applicant_phone TEXT NOT NULL,
    applicant_email TEXT,
    status          TEXT NOT NULL DEFAULT 'PENDING',
    tc_number       TEXT,
    issue_date      TEXT,
    admin_remarks   TEXT,
    requested_at    TEXT NOT NULL,
    updated_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tc_number ON tc_requests(tc_number);

CREATE TABLE IF NOT EXISTS contact_messages (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    phone      TEXT,
    subject    TEXT NOT NULL,
    message    TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'NEW',
    created_at TEXT NOT NULL
);

-- ─── People ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS students (
    id             TEXT PRIMARY KEY,
    admission_no   TEXT UNIQUE NOT NULL,
    full_name      TEXT NOT NULL,
    current_class  TEXT NOT NULL,
    section        TEXT,
    roll_no        TEXT,
    gender         TEXT,
    date_of_birth  TEXT,
    category       TEXT,
    father_name    TEXT,
    mother_name    TEXT,
    guardian_phone TEXT NOT NULL,
    guardian_email TEXT,
    address        TEXT,
    status         TEXT NOT NULL DEFAULT 'ACTIVE',
    photo_url      TEXT,
    created_at     TEXT NOT NULL,
    updated_at     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_students_class ON students(current_class, section);

CREATE TABLE IF NOT EXISTS teachers (
    id            TEXT PRIMARY KEY,
    employee_id   TEXT UNIQUE NOT NULL,
    full_name     TEXT NOT NULL,
    email         TEXT,
    phone         TEXT NOT NULL,
    designation   TEXT,
    department    TEXT,
    qualification TEXT,
    joining_date  TEXT,
    active        INTEGER NOT NULL DEFAULT 1,
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS class_teachers (
    id            TEXT PRIMARY KEY,
    teacher_id    TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    class_name    TEXT NOT NULL,
    section       TEXT NOT NULL,
    academic_year TEXT NOT NULL,
    created_at    TEXT NOT NULL,
    UNIQUE (class_name, section, academic_year)
);

-- ─── Fees ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fee_categories (
    id          TEXT PRIMARY KEY,
    name        TEXT UNIQUE NOT NULL,
    description TEXT,
    created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS fee_payments (
    id             TEXT PRIMARY KEY,
    receipt_no     TEXT UNIQUE NOT NULL,
    student_id     TEXT NOT NULL REFERENCES students(id),
    category_id    TEXT NOT NULL REFERENCES fee_categories(id),
    amount         REAL NOT NULL,
    late_fine      REAL NOT NULL DEFAULT 0,
    total_amount   REAL NOT NULL,
    payment_date   TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    month          TEXT,
    remarks        TEXT,
    created_by     TEXT,
    created_at     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_fee_payments_date ON fee_payments(payment_date);

-- ─── Progress reports ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS report_cycles (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date   TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'OPEN',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subjects (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    code        TEXT NOT NULL,
    class_group TEXT NOT NULL,
    sort_order  INTEGER NOT NULL DEFAULT 0,
    UNIQUE (code, class_group)
);

CREATE TABLE IF NOT EXISTS assessments (
    id                  TEXT PRIMARY KEY,
    cycle_id            TEXT NOT NULL REFERENCES report_cycles(id) ON DELETE CASCADE,
    student_id          TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    status              TEXT NOT NULL DEFAULT 'DRAFT',
    working_days        INTEGER,
    present_days        INTEGER,
    discipline_score    INTEGER,
    homework_score      INTEGER,
    participation_score INTEGER,
    punctuality_score   INTEGER,
    communication_score INTEGER,
    teamwork_score      INTEGER,
    teacher_remarks     TEXT,
    subject_marks       TEXT,
    subject_ratings     TEXT,
    subject_remarks     TEXT,
    created_at          TEXT NOT NULL,
    updated_at          TEXT NOT NULL,
    UNIQUE (cycle_id, student_id)
);

CREATE TABLE IF NOT EXISTS progress_reports (
    id            TEXT PRIMARY KEY,
    cycle_id      TEXT NOT NULL REFERENCES report_cycles(id) ON DELETE CASCADE,
    student_id    TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    assessment_id TEXT REFERENCES assessments(id) ON DELETE SET NULL,
    file_name     TEXT NOT NULL,
    created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS communication_logs (
    id              TEXT PRIMARY KEY,
    channel         TEXT NOT NULL,
    recipient       TEXT NOT NULL,
    subject         TEXT,
    message_preview TEXT,
    status          TEXT NOT NULL,
    error_message   TEXT,
    sent_at         TEXT,
    report_id       TEXT REFERENCES progress_reports(id) ON DELETE SET NULL,
    created_at      TEXT NOT NULL
);

-- ─── Media library ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS media (
    id            TEXT PRIMARY KEY,
    file_name     TEXT NOT NULL,
    original_name TEXT,
    mime          TEXT NOT NULL,
    bytes         INTEGER NOT NULL,
    folder        TEXT NOT NULL DEFAULT 'general',
    uploaded_by   TEXT,
    created_at    TEXT NOT NULL
);
