import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import { randomUUID as uuid } from "crypto";
import { computeReadingTime } from "../utils/readingTime";

interface SeedAdmin {
  id: string;
  name: string;
  email: string;
  password: string;
  role: "SUPER_ADMIN" | "ADMIN" | "EDITOR";
}

// Demo admin accounts — see ADMIN_CREDENTIALS.md. Passwords are bcrypt-hashed
// below before being written to the database; plaintext never touches disk.
const ADMIN_SEED: SeedAdmin[] = [
  {
    id: uuid(),
    name: "Super Admin",
    email: process.env.SEED_ADMIN_EMAIL || "admin@aspcs.patna.ac.in",
    password: process.env.SEED_ADMIN_PASSWORD || "ASPCS@2024#Admin",
    role: "SUPER_ADMIN",
  },
  {
    id: uuid(),
    name: "Office Admin",
    email: "office@aspcs.patna.ac.in",
    password: "Office@ASPCS2024",
    role: "ADMIN",
  },
  {
    id: uuid(),
    name: "Content Editor",
    email: "editor@aspcs.patna.ac.in",
    password: "Editor@ASPCS2024",
    role: "EDITOR",
  },
];

/** Blog seed content — reused verbatim from src/lib/mockBlogData.ts so the
 *  real backend serves the exact same 6 demo posts the frontend previously
 *  faked, including one DRAFT ("Draft: Upcoming Sports Day Event"). */
function blogSeedData(adminId: string, officeId: string, editorId: string) {
  const now = Date.now();
  const iso = (offsetMs: number) => new Date(now - offsetMs).toISOString();

  return [
    {
      title: "Welcome to ASPCS Blog - Annual Day 2024 Celebration",
      slug: "welcome-to-aspcs-blog-annual-day-2024",
      excerpt:
        "Join us as we celebrate the Annual Day 2024 with spectacular performances, awards, and memories that will last a lifetime.",
      content: `<h2>A Grand Celebration</h2><p>Our Annual Day 2024 was a spectacular event filled with joy, talent, and memorable moments. Students from all grades showcased their incredible talents through dance, music, drama, and more.</p><h3>Highlights of the Event</h3><ul><li>Cultural performances by students</li><li>Awards and recognition ceremony</li><li>Special guest appearances</li><li>Parent-teacher interactions</li></ul><p>The event was a huge success thanks to the dedication of our teachers, staff, and the enthusiastic participation of our students.</p>`,
      category: "EVENTS_HIGHLIGHTS",
      authorId: adminId,
      coverImage: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800",
      tags: ["annual day", "celebration", "students", "performance"],
      status: "PUBLISHED",
      featured: true,
      views: 245,
      publishedAt: iso(0),
      createdAt: iso(0),
      updatedAt: iso(0),
      seoTitle: "ASPCS Annual Day 2024 - Grand Celebration",
      seoDescription: "Highlights and moments from ASPCS Annual Day 2024 celebration",
      seoKeywords: ["annual day", "school event", "ASPCS", "celebration"],
    },
    {
      title: "Tips for Parents: Supporting Your Child's Academic Journey",
      slug: "tips-for-parents-supporting-child-academic-journey",
      excerpt:
        "Practical tips and advice for parents to help their children excel academically while maintaining a healthy work-life balance.",
      content: `<h2>Nurturing Academic Success</h2><p>As parents, your involvement in your child's education plays a crucial role in their academic success. Here are some proven strategies to support your child's learning journey.</p><h3>Key Strategies</h3><ol><li>Create a dedicated study space at home</li><li>Establish a consistent routine</li><li>Encourage reading habits</li><li>Stay in touch with teachers</li><li>Balance academics with extracurricular activities</li></ol><p>Remember, every child is unique. What works for one may not work for another, so be patient and flexible in your approach.</p>`,
      category: "PARENTING",
      authorId: editorId,
      coverImage: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800",
      tags: ["parenting", "education", "tips", "academic success"],
      status: "PUBLISHED",
      featured: true,
      views: 189,
      publishedAt: iso(86400000),
      createdAt: iso(86400000),
      updatedAt: iso(86400000),
      seoTitle: null,
      seoDescription: null,
      seoKeywords: [] as string[],
    },
    {
      title: "ASPCS Students Win State-Level Science Olympiad",
      slug: "aspcs-students-win-state-level-science-olympiad",
      excerpt:
        "Our talented students brought home gold medals from the State-Level Science Olympiad, making the entire school proud.",
      content: `<h2>A Proud Moment</h2><p>We are thrilled to announce that our students have won top honors at the State-Level Science Olympiad held last week. This achievement is a testament to their hard work, dedication, and scientific aptitude.</p><h3>Winners</h3><ul><li>Gold Medal - Rahul Sharma (Class IX)</li><li>Silver Medal - Priya Singh (Class X)</li><li>Bronze Medal - Amit Kumar (Class VIII)</li></ul><p>Congratulations to all participants and winners!</p>`,
      category: "ACHIEVEMENTS",
      authorId: adminId,
      coverImage: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=800",
      tags: ["achievement", "science olympiad", "students", "awards"],
      status: "PUBLISHED",
      featured: true,
      views: 312,
      publishedAt: iso(172800000),
      createdAt: iso(172800000),
      updatedAt: iso(172800000),
      seoTitle: null,
      seoDescription: null,
      seoKeywords: [] as string[],
    },
    {
      title: "Understanding CBSE Curriculum Changes for 2024-25",
      slug: "understanding-cbse-curriculum-changes-2024-25",
      excerpt:
        "A comprehensive guide to the latest CBSE curriculum changes and what it means for students and parents.",
      content: `<h2>What's New in CBSE 2024-25</h2><p>The Central Board of Secondary Education (CBSE) has announced several important changes to the curriculum for the academic year 2024-25. Here's what you need to know.</p><h3>Key Changes</h3><ul><li>Enhanced focus on experiential learning</li><li>Introduction of new elective subjects</li><li>Updated assessment patterns</li><li>Digital learning integration</li></ul><p>At ASPCS, we are fully prepared to implement these changes seamlessly.</p>`,
      category: "EDUCATION",
      authorId: officeId,
      coverImage: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=800",
      tags: ["CBSE", "curriculum", "education", "2024-25"],
      status: "PUBLISHED",
      featured: false,
      views: 156,
      publishedAt: iso(259200000),
      createdAt: iso(259200000),
      updatedAt: iso(259200000),
      seoTitle: null,
      seoDescription: null,
      seoKeywords: [] as string[],
    },
    {
      title: "Admission Open for Session 2027-28",
      slug: "admission-open-session-2027-28",
      excerpt:
        "ASPCS is now accepting applications for the academic session 2027-28. Limited seats available for all grades.",
      content: `<h2>Join the ASPCS Family</h2><p>We are excited to announce that admissions are now open for the upcoming academic session 2027-28. ASPCS offers world-class education with a focus on holistic development.</p><h3>Why Choose ASPCS?</h3><ul><li>CBSE affiliated with excellent results</li><li>Experienced and dedicated faculty</li><li>State-of-the-art infrastructure</li><li>Focus on sports and extracurricular activities</li><li>Day, week, and term boarding options</li></ul><p>Apply now and secure your child's future!</p>`,
      category: "ANNOUNCEMENTS",
      authorId: adminId,
      coverImage: "/images/school-building.jpg",
      tags: ["admission", "2027-28", "enrollment", "new students"],
      status: "PUBLISHED",
      featured: false,
      views: 428,
      publishedAt: iso(345600000),
      createdAt: iso(345600000),
      updatedAt: iso(345600000),
      seoTitle: null,
      seoDescription: null,
      seoKeywords: [] as string[],
    },
    {
      title: "Draft: Upcoming Sports Day Event",
      slug: "upcoming-sports-day-event-draft",
      excerpt: "Get ready for the most exciting sports event of the year!",
      content: `<p>Content in progress...</p>`,
      category: "EVENTS_HIGHLIGHTS",
      authorId: editorId,
      coverImage: "",
      tags: ["sports", "event", "upcoming"],
      status: "DRAFT",
      featured: false,
      views: 0,
      publishedAt: null as string | null,
      createdAt: iso(0),
      updatedAt: iso(0),
      seoTitle: null,
      seoDescription: null,
      seoKeywords: [] as string[],
    },
  ];
}

export function seedDatabase(db: Database.Database, opts: { withDemoBlogs: boolean } = { withDemoBlogs: true }) {
  const insertAdmin = db.prepare(`
    INSERT INTO admin_users (id, name, email, password_hash, role, avatar, created_at, updated_at, last_login, is_active)
    VALUES (@id, @name, @email, @password_hash, @role, @avatar, @created_at, @updated_at, NULL, @is_active)
  `);

  // The repository is public, so the demo office/editor passwords are known.
  // In production they are created disabled (they still own the demo blog
  // posts); enable them from User Management after resetting their passwords.
  const prod = process.env.NODE_ENV === "production";

  const nowIso = new Date().toISOString();
  const insertManyAdmins = db.transaction((admins: SeedAdmin[]) => {
    for (const a of admins) {
      insertAdmin.run({
        id: a.id,
        name: a.name,
        email: a.email,
        password_hash: bcrypt.hashSync(a.password, 10),
        role: a.role,
        avatar: null,
        created_at: nowIso,
        updated_at: nowIso,
        is_active: prod && a.role !== "SUPER_ADMIN" ? 0 : 1,
      });
    }
  });
  insertManyAdmins(ADMIN_SEED);

  const adminId = ADMIN_SEED[0].id;
  const officeId = ADMIN_SEED[1].id;
  const editorId = ADMIN_SEED[2].id;

  const insertBlog = db.prepare(`
    INSERT INTO blog_posts (
      id, title, slug, excerpt, content, html_content, category, author_id,
      cover_image, tags, status, featured, views, reading_time, published_at,
      created_at, updated_at, seo_title, seo_description, seo_keywords
    ) VALUES (
      @id, @title, @slug, @excerpt, @content, @html_content, @category, @author_id,
      @cover_image, @tags, @status, @featured, @views, @reading_time, @published_at,
      @created_at, @updated_at, @seo_title, @seo_description, @seo_keywords
    )
  `);

  const posts = blogSeedData(adminId, officeId, editorId);
  const insertManyBlogs = db.transaction((rows: ReturnType<typeof blogSeedData>) => {
    for (const p of rows) {
      insertBlog.run({
        id: uuid(),
        title: p.title,
        slug: p.slug,
        excerpt: p.excerpt,
        content: p.content,
        html_content: p.content,
        category: p.category,
        author_id: p.authorId,
        cover_image: p.coverImage || null,
        tags: JSON.stringify(p.tags),
        status: p.status,
        featured: p.featured ? 1 : 0,
        views: p.views,
        reading_time: computeReadingTime(p.content),
        published_at: p.publishedAt,
        created_at: p.createdAt,
        updated_at: p.updatedAt,
        seo_title: p.seoTitle,
        seo_description: p.seoDescription,
        seo_keywords: JSON.stringify(p.seoKeywords ?? []),
      });
    }
  });
  if (opts.withDemoBlogs) insertManyBlogs(posts);

  console.log(`[seed] Inserted ${ADMIN_SEED.length} admin users and ${posts.length} blog posts.`);
  console.log("[seed] Admin accounts created:");
  for (const a of ADMIN_SEED) {
    console.log(`  - ${a.role.padEnd(12)} ${a.email}`);
  }
  console.log("[seed] Change the default passwords from Admin > User Management after first login.");
}
