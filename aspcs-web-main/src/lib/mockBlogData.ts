// Mock Blog Data for Demo (Remove when backend is ready)

export const MOCK_BLOG_POSTS = [
  {
    id: "1",
    title: "Welcome to ASPCS Blog - Annual Day 2024 Celebration",
    slug: "welcome-to-aspcs-blog-annual-day-2024",
    excerpt: "Join us as we celebrate the Annual Day 2024 with spectacular performances, awards, and memories that will last a lifetime.",
    content: `<h2>A Grand Celebration</h2><p>Our Annual Day 2024 was a spectacular event filled with joy, talent, and memorable moments. Students from all grades showcased their incredible talents through dance, music, drama, and more.</p><h3>Highlights of the Event</h3><ul><li>Cultural performances by students</li><li>Awards and recognition ceremony</li><li>Special guest appearances</li><li>Parent-teacher interactions</li></ul><p>The event was a huge success thanks to the dedication of our teachers, staff, and the enthusiastic participation of our students.</p>`,
    htmlContent: `<h2>A Grand Celebration</h2><p>Our Annual Day 2024 was a spectacular event filled with joy, talent, and memorable moments. Students from all grades showcased their incredible talents through dance, music, drama, and more.</p><h3>Highlights of the Event</h3><ul><li>Cultural performances by students</li><li>Awards and recognition ceremony</li><li>Special guest appearances</li><li>Parent-teacher interactions</li></ul><p>The event was a huge success thanks to the dedication of our teachers, staff, and the enthusiastic participation of our students.</p>`,
    category: "EVENTS_HIGHLIGHTS",
    author: {
      id: "1",
      name: "Super Admin",
      avatar: "",
      role: "Principal",
      bio: "Leading ASPCS towards excellence in education",
    },
    coverImage: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800",
    tags: ["annual day", "celebration", "students", "performance"],
    status: "PUBLISHED",
    featured: true,
    views: 245,
    readingTime: 5,
    publishedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    seoTitle: "ASPCS Annual Day 2024 - Grand Celebration",
    seoDescription: "Highlights and moments from ASPCS Annual Day 2024 celebration",
    seoKeywords: ["annual day", "school event", "ASPCS", "celebration"],
  },
  {
    id: "2",
    title: "Tips for Parents: Supporting Your Child's Academic Journey",
    slug: "tips-for-parents-supporting-child-academic-journey",
    excerpt: "Practical tips and advice for parents to help their children excel academically while maintaining a healthy work-life balance.",
    content: `<h2>Nurturing Academic Success</h2><p>As parents, your involvement in your child's education plays a crucial role in their academic success. Here are some proven strategies to support your child's learning journey.</p><h3>Key Strategies</h3><ol><li>Create a dedicated study space at home</li><li>Establish a consistent routine</li><li>Encourage reading habits</li><li>Stay in touch with teachers</li><li>Balance academics with extracurricular activities</li></ol><p>Remember, every child is unique. What works for one may not work for another, so be patient and flexible in your approach.</p>`,
    htmlContent: `<h2>Nurturing Academic Success</h2><p>As parents, your involvement in your child's education plays a crucial role in their academic success. Here are some proven strategies to support your child's learning journey.</p><h3>Key Strategies</h3><ol><li>Create a dedicated study space at home</li><li>Establish a consistent routine</li><li>Encourage reading habits</li><li>Stay in touch with teachers</li><li>Balance academics with extracurricular activities</li></ol><p>Remember, every child is unique. What works for one may not work for another, so be patient and flexible in your approach.</p>`,
    category: "PARENTING",
    author: {
      id: "3",
      name: "Content Editor",
      avatar: "",
      role: "Education Counselor",
    },
    coverImage: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800",
    tags: ["parenting", "education", "tips", "academic success"],
    status: "PUBLISHED",
    featured: true,
    views: 189,
    readingTime: 4,
    publishedAt: new Date(Date.now() - 86400000).toISOString(),
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "3",
    title: "ASPCS Students Win State-Level Science Olympiad",
    slug: "aspcs-students-win-state-level-science-olympiad",
    excerpt: "Our talented students brought home gold medals from the State-Level Science Olympiad, making the entire school proud.",
    content: `<h2>A Proud Moment</h2><p>We are thrilled to announce that our students have won top honors at the State-Level Science Olympiad held last week. This achievement is a testament to their hard work, dedication, and scientific aptitude.</p><h3>Winners</h3><ul><li>Gold Medal - Rahul Sharma (Class IX)</li><li>Silver Medal - Priya Singh (Class X)</li><li>Bronze Medal - Amit Kumar (Class VIII)</li></ul><p>Congratulations to all participants and winners!</p>`,
    htmlContent: `<h2>A Proud Moment</h2><p>We are thrilled to announce that our students have won top honors at the State-Level Science Olympiad held last week. This achievement is a testament to their hard work, dedication, and scientific aptitude.</p><h3>Winners</h3><ul><li>Gold Medal - Rahul Sharma (Class IX)</li><li>Silver Medal - Priya Singh (Class X)</li><li>Bronze Medal - Amit Kumar (Class VIII)</li></ul><p>Congratulations to all participants and winners!</p>`,
    category: "ACHIEVEMENTS",
    author: {
      id: "1",
      name: "Super Admin",
      avatar: "",
      role: "Principal",
    },
    coverImage: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=800",
    tags: ["achievement", "science olympiad", "students", "awards"],
    status: "PUBLISHED",
    featured: true,
    views: 312,
    readingTime: 3,
    publishedAt: new Date(Date.now() - 172800000).toISOString(),
    createdAt: new Date(Date.now() - 172800000).toISOString(),
    updatedAt: new Date(Date.now() - 172800000).toISOString(),
  },
  {
    id: "4",
    title: "Understanding CBSE Curriculum Changes for 2024-25",
    slug: "understanding-cbse-curriculum-changes-2024-25",
    excerpt: "A comprehensive guide to the latest CBSE curriculum changes and what it means for students and parents.",
    content: `<h2>What's New in CBSE 2024-25</h2><p>The Central Board of Secondary Education (CBSE) has announced several important changes to the curriculum for the academic year 2024-25. Here's what you need to know.</p><h3>Key Changes</h3><ul><li>Enhanced focus on experiential learning</li><li>Introduction of new elective subjects</li><li>Updated assessment patterns</li><li>Digital learning integration</li></ul><p>At ASPCS, we are fully prepared to implement these changes seamlessly.</p>`,
    htmlContent: `<h2>What's New in CBSE 2024-25</h2><p>The Central Board of Secondary Education (CBSE) has announced several important changes to the curriculum for the academic year 2024-25. Here's what you need to know.</p><h3>Key Changes</h3><ul><li>Enhanced focus on experiential learning</li><li>Introduction of new elective subjects</li><li>Updated assessment patterns</li><li>Digital learning integration</li></ul><p>At ASPCS, we are fully prepared to implement these changes seamlessly.</p>`,
    category: "EDUCATION",
    author: {
      id: "2",
      name: "Office Admin",
      avatar: "",
      role: "Academic Coordinator",
    },
    coverImage: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=800",
    tags: ["CBSE", "curriculum", "education", "2024-25"],
    status: "PUBLISHED",
    featured: false,
    views: 156,
    readingTime: 6,
    publishedAt: new Date(Date.now() - 259200000).toISOString(),
    createdAt: new Date(Date.now() - 259200000).toISOString(),
    updatedAt: new Date(Date.now() - 259200000).toISOString(),
  },
  {
    id: "5",
    title: "Admission Open for Session 2027-28",
    slug: "admission-open-session-2027-28",
    excerpt: "ASPCS is now accepting applications for the academic session 2027-28. Limited seats available for all grades.",
    content: `<h2>Join the ASPCS Family</h2><p>We are excited to announce that admissions are now open for the upcoming academic session 2027-28. ASPCS offers world-class education with a focus on holistic development.</p><h3>Why Choose ASPCS?</h3><ul><li>CBSE affiliated with excellent results</li><li>Experienced and dedicated faculty</li><li>State-of-the-art infrastructure</li><li>Focus on sports and extracurricular activities</li><li>Day, week, and term boarding options</li></ul><p>Apply now and secure your child's future!</p>`,
    htmlContent: `<h2>Join the ASPCS Family</h2><p>We are excited to announce that admissions are now open for the upcoming academic session 2027-28. ASPCS offers world-class education with a focus on holistic development.</p><h3>Why Choose ASPCS?</h3><ul><li>CBSE affiliated with excellent results</li><li>Experienced and dedicated faculty</li><li>State-of-the-art infrastructure</li><li>Focus on sports and extracurricular activities</li><li>Day, week, and term boarding options</li></ul><p>Apply now and secure your child's future!</p>`,
    category: "ANNOUNCEMENTS",
    author: {
      id: "1",
      name: "Super Admin",
      avatar: "",
      role: "Principal",
    },
    coverImage: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800",
    tags: ["admission", "2027-28", "enrollment", "new students"],
    status: "PUBLISHED",
    featured: false,
    views: 428,
    readingTime: 4,
    publishedAt: new Date(Date.now() - 345600000).toISOString(),
    createdAt: new Date(Date.now() - 345600000).toISOString(),
    updatedAt: new Date(Date.now() - 345600000).toISOString(),
  },
  {
    id: "6",
    title: "Draft: Upcoming Sports Day Event",
    slug: "upcoming-sports-day-event-draft",
    excerpt: "Get ready for the most exciting sports event of the year!",
    content: `<p>Content in progress...</p>`,
    htmlContent: `<p>Content in progress...</p>`,
    category: "EVENTS_HIGHLIGHTS",
    author: {
      id: "3",
      name: "Content Editor",
      avatar: "",
      role: "Sports Coordinator",
    },
    coverImage: "",
    tags: ["sports", "event", "upcoming"],
    status: "DRAFT",
    featured: false,
    views: 0,
    readingTime: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export function getMockBlogs(params?: { 
  page?: number; 
  size?: number; 
  category?: string; 
  status?: string; 
  featured?: boolean;
}) {
  let filtered = [...MOCK_BLOG_POSTS];

  if (params?.category && params.category !== "ALL") {
    filtered = filtered.filter(b => b.category === params.category);
  }

  if (params?.status && params.status !== "ALL") {
    filtered = filtered.filter(b => b.status === params.status);
  }

  if (params?.featured !== undefined) {
    filtered = filtered.filter(b => b.featured === params.featured);
  }

  const page = params?.page ?? 0;
  const size = params?.size ?? 20;
  const start = page * size;
  const end = start + size;

  return {
    content: filtered.slice(start, end),
    totalElements: filtered.length,
    totalPages: Math.ceil(filtered.length / size),
    page,
    size,
    first: page === 0,
    last: end >= filtered.length,
  };
}

export function getMockBlogBySlug(slug: string) {
  return MOCK_BLOG_POSTS.find(b => b.slug === slug) || null;
}

export function getMockFeaturedBlogs() {
  return MOCK_BLOG_POSTS.filter(b => b.featured && b.status === "PUBLISHED");
}

export function getMockLatestBlogs(limit = 5) {
  return MOCK_BLOG_POSTS
    .filter(b => b.status === "PUBLISHED")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}

export function getMockPublishedBlogs(page = 0, size = 20) {
  const published = MOCK_BLOG_POSTS.filter(b => b.status === "PUBLISHED");
  const start = page * size;
  const end = start + size;
  
  return {
    content: published.slice(start, end),
    totalElements: published.length,
    totalPages: Math.ceil(published.length / size),
    page,
    size,
    first: page === 0,
    last: end >= published.length,
  };
}
