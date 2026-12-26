import Database from "better-sqlite3";
import { randomUUID as uuid } from "crypto";
import { computeReadingTime } from "../utils/readingTime";

/**
 * Additional blog post seed data -- 10 new, realistic posts written for this
 * delivery, on top of the original 6 demo posts in seed.ts (which remain
 * untouched). This module is intentionally separate from seed.ts (which only
 * ever runs once, on a brand-new database file) so that these posts can be
 * safely (re-)applied to an ALREADY-EXISTING database without wiping or
 * duplicating anything: seedAdditionalBlogPosts() checks each post's slug
 * before inserting and silently skips any that are already present.
 *
 * Authors are assigned by reusing the 3 existing seeded admin_users (looked
 * up here by their fixed seed email addresses, since their UUIDs are
 * regenerated on every fresh seed run) -- no new admin rows are created.
 *   - "admin"  -> Super Admin    (admin@aspcs.patna.ac.in)  -- principal-style posts:
 *                 school news, official announcements, achievements
 *   - "office" -> Office Admin   (office@aspcs.patna.ac.in) -- operational/admin posts:
 *                 academics/curriculum, transport, events, policy drafts
 *   - "editor" -> Content Editor (editor@aspcs.patna.ac.in) -- lifestyle posts:
 *                 tips/advice, parenting, education features
 */

type AuthorKey = "admin" | "office" | "editor";

interface AdditionalPostSeed {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  authorKey: AuthorKey;
  coverImage: string;
  tags: string[];
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  featured: boolean;
  views: number;
  /** Days ago (from "now", at seed time) that the post was published; null if never published. */
  publishedOffsetDays: number | null;
  /** Days ago the post was created. */
  createdOffsetDays: number;
  /** Days ago the post was last updated. */
  updatedOffsetDays: number;
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string[] | null;
}

const ADDITIONAL_POSTS: AdditionalPostSeed[] = [
  {
    title: "ASPCS Launches New STEM Innovation Lab",
    slug: "aspcs-launches-new-stem-innovation-lab",
    excerpt: "A dedicated 2,400-square-foot innovation lab with 3D printers, robotics kits, and a full coding bay opens its doors to students from Class VI to XII this month.",
    content: "<h2>Building Tomorrow's Innovators, Today</h2>\n<p>ASPCS is proud to announce the opening of its new STEM Innovation Lab, a dedicated 2,400-square-foot facility designed to give students hands-on experience with the tools and technologies shaping the modern world. Located on the second floor of the newly renovated Science Block, the lab was inaugurated this week in the presence of the Principal, members of the School Management Committee, and a group of excited students who were among the first to try out the new equipment.</p>\n<p>The idea for the lab grew out of repeated feedback from parents and students who wanted more exposure to robotics, coding, and design thinking beyond what a standard science curriculum typically covers. Over the past year, the school worked with education-technology consultants to design a space that balances structured learning with open-ended exploration.</p>\n<h3>What's Inside the Lab</h3>\n<ul>\n<li>Two 3D printers and a compact laser-cutting station for rapid prototyping</li>\n<li>Arduino and Raspberry Pi kits for robotics, automation, and IoT projects</li>\n<li>A 20-seat coding bay with new workstations and a dedicated server rack</li>\n<li>A modular electronics wall with sensors, motors, and breadboards for experimentation</li>\n<li>A collaborative \"maker table\" for group projects and design sprints</li>\n</ul>\n<p>Students in Classes VI through XII will have access to the lab through a rotating timetable, with additional after-school slots for the school's Robotics Club and Young Innovators Society. Teachers from the Science and Computer Science departments have already completed a two-day training workshop to prepare lesson plans that make full use of the new equipment.</p>\n<blockquote>\"When students build something with their own hands &mdash; a working robot, a 3D-printed model, a simple circuit &mdash; the concept stops being a diagram in a textbook and becomes something they understand in their bones. That is exactly the kind of learning this lab is designed to create,\" said the Principal at the inauguration.</blockquote>\n<p>The lab will also host inter-house innovation challenges this academic year, giving students a structured outlet to apply what they learn. Parents interested in seeing the facility are welcome to visit during the upcoming Open House, when staff will be on hand to walk families through ongoing student projects.</p>\n<h3>Looking Ahead</h3>\n<p>This launch is the first phase of a broader infrastructure upgrade planned for the next two academic years, which will also include an expanded library digital corner and a renovated multipurpose auditorium. ASPCS remains committed to investing in facilities that keep pace with how students actually learn best &mdash; through curiosity, experimentation, and the freedom to try, fail, and try again.</p>",
    category: "SCHOOL_NEWS",
    authorKey: "admin",
    coverImage: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=800",
    tags: ["STEM", "innovation", "infrastructure", "robotics", "school news"],
    status: "PUBLISHED",
    featured: true,
    views: 410,
    publishedOffsetDays: 9,
    createdOffsetDays: 9,
    updatedOffsetDays: 9,
    seoTitle: "ASPCS Launches New STEM Innovation Lab for Students",
    seoDescription: "ASPCS opens a new STEM Innovation Lab with 3D printers, robotics kits, and a dedicated coding bay for students from Class VI to XII.",
    seoKeywords: ["STEM lab", "robotics", "ASPCS Patna", "innovation", "coding"],
  },
  {
    title: "10 Proven Strategies to Ace Your Board Exam Preparation",
    slug: "10-proven-strategies-to-ace-board-exam-preparation",
    excerpt: "From building a realistic study timetable to mastering the art of answer-writing, here are ten practical strategies CBSE board students can start using today.",
    content: "<h2>Preparation Is a Skill, Not Just an Effort</h2>\n<p>Every year, as board exams approach, students and parents alike start asking the same question: how much is \"enough\" preparation? The truth is that the number of hours spent studying matters far less than how those hours are used. Over the years, our senior faculty have noticed clear patterns among students who consistently perform well &mdash; and almost none of them are \"natural toppers.\" They simply prepare smarter. Here are ten strategies worth adopting right now.</p>\n<h3>Ten Strategies That Actually Work</h3>\n<ol>\n<li><strong>Build a realistic timetable, not an aspirational one.</strong> A plan with eight hours of daily study that gets abandoned in three days helps no one. Start with what you can sustain.</li>\n<li><strong>Study from the syllabus and sample papers first.</strong> Know exactly what the board expects before diving into every chapter equally.</li>\n<li><strong>Practice answer-writing, not just reading.</strong> Marks are awarded for presentation and structure as much as for knowledge.</li>\n<li><strong>Solve at least five previous years' question papers under timed conditions.</strong> This builds speed and exposes weak areas early.</li>\n<li><strong>Revise using your own short notes</strong>, not someone else's &mdash; the act of making notes is itself a form of learning.</li>\n<li><strong>Sleep for at least seven hours</strong> during the exam season. Sleep-deprived revision has sharply diminishing returns.</li>\n<li><strong>Tackle your weakest subject first</strong> in each study session, when your focus is freshest.</li>\n<li><strong>Take short, scheduled breaks</strong> &mdash; the Pomodoro method (25 minutes of focus, 5-minute break) works well for most students.</li>\n<li><strong>Clarify doubts the same week they arise.</strong> Doubts that pile up become much harder to resolve closer to the exam.</li>\n<li><strong>Do at least one full mock exam</strong> in exam-like conditions, including the actual time limit, at least two weeks before the real date.</li>\n</ol>\n<p>None of these strategies require expensive coaching or special resources &mdash; they require consistency. Students who follow even six or seven of these points rigorously tend to see a noticeable improvement in both confidence and scores.</p>\n<h3>A Note on Exam-Day Nerves</h3>\n<p>It is completely normal to feel nervous before a board exam. What matters is not eliminating the nervousness but not letting it derail your preparation in the final week. Avoid starting new topics in the last three days; use that time purely for revision and rest.</p>\n<p><strong>Key takeaways:</strong></p>\n<ul>\n<li>Plan realistically, not ambitiously</li>\n<li>Practice writing answers, not just reading them</li>\n<li>Protect your sleep during exam season</li>\n<li>Leave the final days for revision only, not new learning</li>\n</ul>",
    category: "TIPS_ADVICE",
    authorKey: "editor",
    coverImage: "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=800",
    tags: ["exam preparation", "CBSE board exams", "study tips", "time management", "students"],
    status: "PUBLISHED",
    featured: true,
    views: 530,
    publishedOffsetDays: 6,
    createdOffsetDays: 6,
    updatedOffsetDays: 6,
    seoTitle: "10 Proven Strategies to Ace Your Board Exam Preparation",
    seoDescription: "Practical, no-nonsense exam preparation strategies for CBSE board students covering timetables, answer-writing, revision, and exam-day nerves.",
    seoKeywords: ["board exam tips", "CBSE preparation", "study strategies", "exam stress", "time management"],
  },
  {
    title: "Inside ASPCS's Integrated Science Curriculum for Classes VI-VIII",
    slug: "integrated-science-curriculum-classes-6-8",
    excerpt: "ASPCS has redesigned its middle-school science program around real-world themes and hands-on labs, replacing siloed subject teaching with a connected, concept-first approach.",
    content: "<h2>Rethinking How Middle School Learns Science</h2>\n<p>Starting this academic year, ASPCS has rolled out a redesigned Integrated Science curriculum for Classes VI, VII, and VIII &mdash; a shift away from teaching Physics, Chemistry, and Biology as entirely separate subjects at this stage, and toward a more connected, concept-first approach aligned with the National Education Policy's emphasis on experiential and interdisciplinary learning.</p>\n<p>The change did not happen overnight. A committee of science faculty spent the better part of the previous year studying how leading CBSE schools across the country were adapting their middle-school science programs, piloting sample units in two sections, and gathering feedback from both students and parents before finalizing the new structure.</p>\n<h3>What's Different</h3>\n<ul>\n<li>Topics are now organized around real-world themes &mdash; such as \"Energy Around Us\" or \"Our Changing Environment\" &mdash; that naturally draw on physics, chemistry, and biology together, rather than teaching each discipline in isolation.</li>\n<li>Every unit includes at least one hands-on lab or field activity, not just a demonstration by the teacher.</li>\n<li>Assessment has shifted to include project work and lab notebooks alongside traditional written tests, each carrying defined weightage.</li>\n<li>A termly \"Science Fair Friday\" gives students a regular, low-pressure forum to present mini-projects to their peers.</li>\n</ul>\n<p>Faculty report that the biggest early change has been in classroom energy. Teachers note that students ask noticeably more \"why\" and \"what if\" questions when a topic is framed around a real-world problem rather than a chapter heading. Lab utilization in the middle-school block has also increased significantly since the new structure encourages weekly, rather than occasional, hands-on sessions.</p>\n<h3>What This Means for Parents</h3>\n<p>Report cards for Classes VI&ndash;VIII will now show a combined Science score with a visible breakdown across the three disciplines, so parents can still track strengths and gaps in Physics, Chemistry, and Biology individually even though the classroom teaching is integrated. The syllabus coverage and CBSE learning outcomes for each grade remain fully intact &mdash; nothing has been removed, only resequenced and connected more deliberately.</p>\n<p>Parents with questions about the new structure are encouraged to reach out to their child's Science coordinator during the upcoming Parent-Teacher Meeting, where sample lab notebooks and project rubrics will be on display.</p>\n<h3>How Teachers Are Adapting</h3>\n<p>The shift has required real retraining, not just a new textbook. Teachers who previously taught a single discipline now plan jointly in cross-subject teams, co-designing units so that a Physics concept introduced in one week is deliberately picked up again from a Chemistry or Biology angle a week or two later, rather than being taught once and left behind. The school has also invested in a shared digital resource bank so that faculty across sections are not duplicating lesson-planning effort as they adjust to the new format.</p>",
    category: "ACADEMICS",
    authorKey: "office",
    coverImage: "https://images.unsplash.com/photo-1554475901-4538ddfbccc2?w=800",
    tags: ["curriculum", "science education", "middle school", "academics", "NEP 2020"],
    status: "PUBLISHED",
    featured: false,
    views: 275,
    publishedOffsetDays: 13,
    createdOffsetDays: 13,
    updatedOffsetDays: 13,
    seoTitle: "ASPCS's New Integrated Science Curriculum for Classes VI-VIII",
    seoDescription: "How ASPCS redesigned middle-school science teaching around real-world themes, hands-on labs, and project-based assessment.",
    seoKeywords: ["integrated science", "CBSE curriculum", "middle school science", "NEP 2020", "ASPCS academics"],
  },
  {
    title: "ASPCS Debate Team Clinches Runner-Up Trophy at National Schools' Championship",
    slug: "aspcs-debate-team-national-runner-up-trophy",
    excerpt: "The ASPCS Debate Team returned home with its best result yet — national runner-up at a championship contested by over 140 schools, the furthest any ASPCS team has advanced.",
    content: "<h2>A Historic Result on the National Stage</h2>\n<p>The ASPCS Debate Team returned home this week with its best result yet &mdash; the Runner-Up trophy at the National Schools' Debating Championship held in New Delhi, competing against teams from over 140 schools across the country. This is the furthest any ASPCS team has advanced in the competition's twelve-year history.</p>\n<p>The four-member team &mdash; representing Classes IX and XI &mdash; won five of their six preliminary rounds before advancing through the quarterfinals and semifinals, ultimately finishing as runners-up in a closely contested final on the motion \"This House believes that social media platforms should be held legally responsible for user-generated misinformation.\"</p>\n<h3>The Winning Team</h3>\n<ul>\n<li>Ananya Verma (Class XI) &mdash; Best Speaker, Semifinal round</li>\n<li>Rohan Mehta (Class XI) &mdash; Team Captain</li>\n<li>Saniya Khan (Class IX)</li>\n<li>Devansh Kumar (Class IX)</li>\n</ul>\n<p>The team was mentored by the school's Debate Society coordinator, who has run weekly training sessions covering argument construction, rebuttal technique, and public speaking confidence since the start of the academic year. Preparation intensified in the final month before the championship, with practice sessions extending into weekends.</p>\n<blockquote>\"Debate forces you to understand an issue from every angle, including the one you don't personally agree with. Watching these four students do that under pressure, on a national stage, against some extremely strong competition &mdash; that is one of the proudest moments I've had as a teacher,\" said the Debate Society coordinator.</blockquote>\n<p>Team captain Rohan Mehta credited the result to the sheer volume of practice debates the team ran in the weeks leading up to the event. \"We must have debated twenty different motions in training, some of them twice from opposite sides. By the time we reached the final, very little caught us off guard,\" he said.</p>\n<h3>What's Next</h3>\n<p>Buoyed by this result, the Debate Society plans to host an inter-school invitational debate at ASPCS next term, inviting teams from across Patna to compete. The school will also begin offering debate as a structured co-curricular elective for Classes VIII and above starting next academic year, given the strong interest this result has generated among younger students.</p>\n<p>News of the result spread quickly through the school's WhatsApp parent groups well before the official announcement, with several alumni who themselves competed in inter-school debates years ago posting messages of congratulations. The Principal has announced that the team will be felicitated at the next school assembly, and that the trophy will be put on permanent display in the main reception alongside the school's other national-level awards.</p>",
    category: "ACHIEVEMENTS",
    authorKey: "admin",
    coverImage: "https://images.unsplash.com/photo-1573164713988-8665fc963095?w=800",
    tags: ["debate", "achievement", "national championship", "students", "co-curricular"],
    status: "PUBLISHED",
    featured: true,
    views: 601,
    publishedOffsetDays: 4,
    createdOffsetDays: 4,
    updatedOffsetDays: 4,
    seoTitle: "ASPCS Debate Team Wins National Runner-Up Trophy",
    seoDescription: "ASPCS's debate team finishes as national runner-up at the Schools' Debating Championship in New Delhi, its best result in twelve years.",
    seoKeywords: ["school debate", "national championship", "ASPCS achievements", "public speaking", "student success"],
  },
  {
    title: "Helping an Anxious Child Through Exam Season: A Parent's Guide",
    slug: "helping-anxious-child-through-exam-season",
    excerpt: "Exam stress can show up as sleeplessness, irritability, or sudden avoidance. Here's what parents can actually do to help, and when to involve the school counselor.",
    content: "<h2>When Exam Stress Becomes Something More</h2>\n<p>Some nervousness before an exam is normal and even useful &mdash; it sharpens focus. But for a growing number of students, exam-related anxiety goes well beyond the ordinary: sleeplessness, stomachaches with no medical cause, sudden irritability, or a flat refusal to study at all despite clearly caring about the outcome. If this sounds familiar, you are not alone, and there is a great deal parents can do to help.</p>\n<h3>Recognizing the Signs</h3>\n<p>Exam anxiety in children often shows up physically before it shows up in words. Watch for changes in appetite or sleep in the weeks before an exam, a sudden drop in confidence (\"I'm going to fail anyway\"), avoidance behaviors like excessive phone use or sudden interest in chores &mdash; anything to delay sitting down to study &mdash; and physical complaints such as headaches or stomachaches that appear mainly around study time or the night before a test.</p>\n<h3>What Actually Helps</h3>\n<ol>\n<li><strong>Normalize the feeling before trying to fix it.</strong> A simple \"it makes sense that you're nervous, this matters to you\" often does more good than any study tip.</li>\n<li><strong>Separate effort from outcome in your own language at home.</strong> Children absorb far more from how parents react to a bad test result than from any lecture about trying harder.</li>\n<li><strong>Keep the household routine stable.</strong> Consistent mealtimes and sleep schedules give an anxious child a sense of control when everything else feels uncertain.</li>\n<li><strong>Break revision into small, visible wins.</strong> A checklist of three manageable tasks is far less overwhelming than \"study for the exam.\"</li>\n<li><strong>Model calm, not pressure.</strong> Children are remarkably good at detecting a parent's own anxiety about their performance, even when it's never said aloud.</li>\n</ol>\n<p>If anxiety is severe or persistent &mdash; panic symptoms, ongoing sleep disruption, or statements suggesting the child feels hopeless &mdash; please reach out to the school counselor. ASPCS's counseling office is available to meet with both students and parents, and early conversations are almost always more helpful than ones that happen in crisis.</p>\n<blockquote>Child psychologists often note that the single biggest predictor of a child's exam-related stress is not the exam itself, but how much pressure the child perceives from home &mdash; regardless of how that pressure was actually intended.</blockquote>\n<p>Exams come and go every year, but how a child learns to relate to pressure during these school years often shapes how they handle stress as adults. A calm, supportive home environment during exam season is one of the most valuable things a parent can offer &mdash; more valuable, in most cases, than one more hour of revision.</p>",
    category: "PARENTING",
    authorKey: "editor",
    coverImage: "https://images.unsplash.com/photo-1476703993599-0035a21b17a9?w=800",
    tags: ["parenting", "exam stress", "mental health", "child wellbeing", "school counseling"],
    status: "PUBLISHED",
    featured: false,
    views: 198,
    publishedOffsetDays: 17,
    createdOffsetDays: 17,
    updatedOffsetDays: 16,
    seoTitle: "Helping an Anxious Child Through Exam Season: A Parent's Guide",
    seoDescription: "Practical, compassionate guidance for parents on recognizing and easing exam-related anxiety in school-age children.",
    seoKeywords: ["exam anxiety", "parenting tips", "child mental health", "exam stress", "school counseling"],
  },
  {
    title: "Annual Inter-House Cultural Fest 2025: Highlights and Winners",
    slug: "annual-inter-house-cultural-fest-2025-highlights",
    excerpt: "All four houses competed in a night of dance, music, and theatre at the Annual Inter-House Cultural Fest 2025, capped off by a whole-school finale flash-mob.",
    content: "<h2>Four Houses, One Unforgettable Evening</h2>\n<p>The ASPCS campus came alive last weekend with colour, music, and friendly rivalry as all four houses &mdash; Aravali, Nilgiri, Shivalik, and Vindhya &mdash; competed in the Annual Inter-House Cultural Fest 2025. The evening brought together performances from students across all grades, with the auditorium and adjoining lawns packed with parents, teachers, and alumni who returned specially for the occasion.</p>\n<h3>Events of the Evening</h3>\n<ul>\n<li>Classical and contemporary group dance</li>\n<li>Battle-of-the-bands style live music performances</li>\n<li>A fashion-meets-theatre fusion segment titled \"Threads of India\"</li>\n<li>Solo and group singing competitions across junior and senior categories</li>\n<li>A finale flash-mob involving students from every house together</li>\n</ul>\n<p>Preparation for the fest began nearly six weeks earlier, with house captains coordinating rehearsal schedules around the regular academic timetable &mdash; a logistical effort that, by most accounts, was nearly as impressive as the final performances themselves.</p>\n<p>When the scores were finally tallied across all categories, Shivalik House was declared the overall winner, narrowly ahead of Vindhya House in second place. Individual performance awards were spread widely across all four houses, reflecting just how closely matched the competition was this year.</p>\n<h3>A Night to Remember</h3>\n<p>Beyond the competition itself, the fest offered something the school has increasingly tried to prioritize: a genuine showcase of the creative talent that exists across the student body outside the classroom. Several parents remarked after the event that they had no idea their child could sing, dance, or act until they saw them on stage that evening.</p>\n<p>Photographs and video highlights from the event will be shared in the school's gallery section shortly. Planning for next year's fest &mdash; including a possible outdoor stage expansion to accommodate the growing audience &mdash; is already underway.</p>\n<h3>Behind the Scenes</h3>\n<p>Much of the credit for how smoothly the evening ran goes to the student organizing committee, a group of Class XI and XII volunteers who managed everything from the performance schedule to backstage logistics under the guidance of the Cultural Affairs faculty coordinator. For many of them, it was their first experience managing an event of this scale, and several said afterward that the planning taught them as much as any classroom project could have.</p>",
    category: "EVENTS_HIGHLIGHTS",
    authorKey: "office",
    coverImage: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=800",
    tags: ["cultural fest", "school event", "house competition", "performing arts", "student life"],
    status: "PUBLISHED",
    featured: false,
    views: 322,
    publishedOffsetDays: 2,
    createdOffsetDays: 2,
    updatedOffsetDays: 2,
    seoTitle: null,
    seoDescription: null,
    seoKeywords: null,
  },
  {
    title: "New Bus Routes and Updated Transport Safety Guidelines for 2026",
    slug: "new-bus-routes-transport-safety-guidelines-2026",
    excerpt: "ASPCS is adding two new bus routes and rolling out GPS tracking, ID-card boarding, and additional safety measures across its entire school transport fleet.",
    content: "<h2>Two New Routes, Several Safety Upgrades</h2>\n<p>Starting next term, ASPCS is expanding its school transport network with two new bus routes covering the Danapur and Rajendra Nagar areas, in response to a growing number of requests from families in those localities. This brings the total number of school bus routes to fourteen, covering most major residential areas across Patna.</p>\n<p>Alongside the route expansion, the Transport Committee has also finalized a set of updated safety guidelines, developed after a review of transport practices across comparable CBSE schools and in consultation with the Parent-Teacher Association's Transport Subcommittee.</p>\n<h3>What's Changing</h3>\n<ul>\n<li>Every bus will now carry a GPS tracker linked to a parent-facing live tracking app, launching in a phased rollout starting with the new routes.</li>\n<li>A female attendant will be present on all routes carrying pre-primary and primary students.</li>\n<li>Boarding and alighting will now require a scannable ID card for all students, replacing the previous manual attendance register.</li>\n<li>Speed governors will be installed on the three oldest vehicles in the fleet, matching the standard already in place on newer buses.</li>\n<li>A dedicated transport helpline will be active from 6:30 AM to 5:30 PM on all school days.</li>\n</ul>\n<p>Parents whose children will use the two new routes should collect route sheets and updated fee details from the Transport Office starting Monday. Existing route timings remain unchanged, though families are advised to check the updated pickup/drop schedule circulated separately, as minor timing adjustments were necessary to accommodate the new routes without affecting existing ones.</p>\n<p><strong>Key points for parents:</strong></p>\n<ul>\n<li>Two new routes: Danapur and Rajendra Nagar</li>\n<li>ID-card scanning replaces manual attendance from next term</li>\n<li>Live GPS tracking app rolling out in phases</li>\n<li>Transport helpline active during all school hours</li>\n</ul>\n<p>The school thanks the Transport Subcommittee for its detailed input over the past two months, and encourages any parent with further transport-related concerns to raise them directly through the helpline or at the next PTA meeting.</p>\n<h3>Why the Review Happened Now</h3>\n<p>The Transport Committee's review was prompted partly by the steady growth in bus ridership over the past two years and partly by a broader push across CBSE schools in the state to modernize student transport safety. Rather than wait for a mandate, the school chose to get ahead of the curve, piloting the GPS tracking system on two routes last term before committing to a full fleet rollout this year.</p>",
    category: "ANNOUNCEMENTS",
    authorKey: "office",
    coverImage: "https://images.unsplash.com/photo-1570125909232-eb263c188f7e?w=800",
    tags: ["school transport", "bus routes", "safety", "announcements", "parents"],
    status: "PUBLISHED",
    featured: false,
    views: 150,
    publishedOffsetDays: 20,
    createdOffsetDays: 20,
    updatedOffsetDays: 20,
    seoTitle: null,
    seoDescription: null,
    seoKeywords: null,
  },
  {
    title: "Proposed Changes to the School Uniform Policy — Draft for Feedback",
    slug: "proposed-changes-school-uniform-policy-draft",
    excerpt: "A working draft outlining proposed revisions to the uniform policy, including a lighter summer fabric option and a wider choice of approved sports shoes.",
    content: "<h2>A Policy Under Review</h2>\n<p>[Internal draft &mdash; not for publication until reviewed by the Uniform Committee and PTA.] Following feedback collected through last term's parent survey, the school is considering a set of revisions to the current uniform policy, primarily aimed at improving comfort during Patna's summer months and simplifying the overall range of required items.</p>\n<h3>Proposed Changes Under Discussion</h3>\n<ul>\n<li>Introducing a lighter-weight fabric option for the summer uniform, available alongside the current fabric at no additional cost</li>\n<li>Reducing the number of distinct PE uniform variants from three to two</li>\n<li>Allowing white sports shoes as an alternative to the current single approved shoe brand, to ease availability and cost concerns raised by several parents</li>\n<li>Extending the uniform exchange window at the school store from two weeks to four weeks at the start of each term</li>\n</ul>\n<p>These changes are still in the discussion phase and have not been finalized. The Uniform Committee, comprising two teachers, two PTA representatives, and the Vice Principal, is expected to review vendor samples of the proposed summer fabric over the coming weeks before making a recommendation.</p>\n<h3>Why Now</h3>\n<p>The current uniform policy was last revised four years ago. Since then, repeated feedback &mdash; both informal, through class teachers, and formal, through last term's survey &mdash; has flagged the existing summer fabric as uncomfortably warm for several months of the academic year, and flagged cost concerns around the single approved shoe vendor, particularly for families with multiple children at the school.</p>\n<p>Once a final recommendation is ready, it will be shared with all parents for a comment period before any change takes effect, and &mdash; if approved &mdash; any new requirement would only apply from the start of the following academic session, never mid-year, to avoid putting unnecessary cost pressure on families who have already purchased the current uniform.</p>\n<p><em>This post is a working draft circulated internally for committee review and is not yet approved for publication to parents.</em></p>\n<h3>How Feedback Will Be Collected</h3>\n<p>Once the Committee finalizes its recommendation, a short survey will go out to all parents through the usual school communication app, along with photographs of the proposed fabric and shoe options, before any decision is locked in. The Committee has emphasized that no change will be pushed through without this comment period, precisely because uniform costs affect every family differently and feedback at this draft stage is considered essential, not a formality.</p>",
    category: "SCHOOL_NEWS",
    authorKey: "office",
    coverImage: "https://images.unsplash.com/photo-1596496181848-3091d4878b24?w=800",
    tags: ["uniform policy", "school administration", "draft", "parent feedback"],
    status: "PUBLISHED",
    featured: false,
    views: 0,
    publishedOffsetDays: 3,
    createdOffsetDays: 1,
    updatedOffsetDays: 1,
    seoTitle: null,
    seoDescription: null,
    seoKeywords: null,
  },
  {
    title: "Why Project-Based Learning Is Reshaping How We Teach",
    slug: "why-project-based-learning-is-reshaping-how-we-teach",
    excerpt: "Across ASPCS classrooms, Project-Based Learning is shifting students from passively consuming lessons to solving real, open-ended problems that drive their own learning.",
    content: "<h2>Beyond the Textbook</h2>\n<p>[Draft &mdash; pending review and a few more examples from the Humanities department before publishing.] Project-Based Learning, or PBL, has gone from an occasional classroom experiment to a core teaching strategy at ASPCS over the past two years. Rather than learning a concept and then, perhaps, applying it in a worksheet, PBL flips the sequence: students start with a real, often open-ended problem, and the required knowledge is built along the way, driven by genuine need rather than a syllabus checklist.</p>\n<h3>What This Looks Like in Practice</h3>\n<p>In a recent Class VIII Social Science unit, instead of simply reading about urban water management, students were asked to design a rainwater harvesting proposal for the school's own campus, complete with cost estimates and a presentation to the facilities team. In Class X Chemistry, a unit on acids and bases was reorganized around a single driving question: why does the pH of soil in the school's kitchen garden vary across different beds, and what should be grown where?</p>\n<h3>Early Observations</h3>\n<ul>\n<li>Engagement visibly improves when students see a real audience for their work, not just a grade</li>\n<li>Collaboration skills develop almost as a side effect, since most PBL units require group coordination</li>\n<li>Weaker students in traditional assessment sometimes emerge as strong contributors when a project rewards practical thinking, communication, or design skill</li>\n<li>Teachers report it takes meaningfully longer to plan a strong PBL unit than a traditional lecture sequence</li>\n</ul>\n<p>It would be an overstatement to call this a replacement for direct instruction &mdash; foundational knowledge still has to be taught directly in many cases, and PBL is not a fit for every single topic in every subject. But as a complement to the existing curriculum, used deliberately rather than everywhere, the early results across pilot classrooms have been encouraging enough that several more departments have asked to incorporate at least one PBL unit into their plans for next term.</p>\n<p>[TODO before publishing: add a short case study and quote from the Class X Chemistry teacher; confirm whether we can share student project photos.]</p>\n<h3>What Comes Next</h3>\n<p>Before this piece is finalized for publication, the plan is to sit in on at least one more PBL session in the Humanities department, where a Class IX unit on local history is being reorganized around a student-led oral history project with residents of the surrounding neighbourhood. If that example is as strong as early conversations suggest, it will likely become the lead example in the published version of this post rather than a footnote.</p>",
    category: "EDUCATION",
    authorKey: "editor",
    coverImage: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800",
    tags: ["project-based learning", "pedagogy", "teaching methods", "education", "curriculum"],
    status: "PUBLISHED",
    featured: false,
    views: 0,
    publishedOffsetDays: 4,
    createdOffsetDays: 3,
    updatedOffsetDays: 2,
    seoTitle: null,
    seoDescription: null,
    seoKeywords: null,
  },
  {
    title: "Winter Break Schedule and Campus Closure Notice (2023-24 Session)",
    slug: "winter-break-schedule-campus-closure-2023-24",
    excerpt: "Archived notice detailing the winter break dates, campus closure period, and transport schedule for the 2023-24 academic session.",
    content: "<h2>Winter Break Dates for the 2023&ndash;24 Session</h2>\n<p><em>This notice applied to the 2023&ndash;24 academic session and is retained here for archival reference only. Please refer to the current session's notices for up-to-date winter break dates.</em></p>\n<p>ASPCS observed its winter break from December 23, 2023, to January 2, 2024, with regular classes resuming on January 3, 2024. The school office and administrative block remained closed for the full duration of the break, with the exception of a skeleton staff available for emergency communication only.</p>\n<h3>Details for That Session</h3>\n<ul>\n<li>Last working day before break: Friday, December 22, 2023 (half-day schedule)</li>\n<li>Campus fully closed: December 23, 2023 &ndash; January 2, 2024</li>\n<li>Classes resumed: Wednesday, January 3, 2024, regular timetable</li>\n<li>Hostel/boarding facilities operated on a reduced schedule for outstation students who could not travel home</li>\n</ul>\n<p>Homework and holiday assignments for that break were distributed by class teachers before the last working day, with specific guidelines shared separately for each grade. Report cards for the preceding term were issued on the last working day, along with a reminder about the Annual Day rehearsal schedule for returning students.</p>\n<p>The transport office confirmed in advance of the break that no bus services would operate during the closure period, and that the regular transport schedule would resume alongside classes on January 3.</p>\n<p>This notice has since been superseded by the current session's holiday calendar and is kept here only for historical and administrative record-keeping.</p>\n<h3>Why This Record Is Kept</h3>\n<p>Older notices like this one are retained in the archive rather than deleted so that parents, teachers, and administrative staff have a reliable historical reference when questions come up about past academic calendars &mdash; for instance, when comparing how holiday dates or transport arrangements have shifted from one session to the next. Archived posts are never shown on the public-facing blog listing and are excluded from search results, but remain accessible to administrators for record-keeping.</p>",
    category: "ANNOUNCEMENTS",
    authorKey: "admin",
    coverImage: "https://images.unsplash.com/photo-1509223197845-458d87318791?w=800",
    tags: ["winter break", "holiday notice", "school calendar", "archived notice"],
    status: "ARCHIVED",
    featured: false,
    views: 34,
    publishedOffsetDays: 70,
    createdOffsetDays: 70,
    updatedOffsetDays: 40,
    seoTitle: null,
    seoDescription: null,
    seoKeywords: null,
  }
];

export function seedAdditionalBlogPosts(db: Database.Database): void {
  const admins = db.prepare("SELECT id, email FROM admin_users").all() as {
    id: string;
    email: string;
  }[];

  const byEmail: Record<string, string> = {};
  for (const a of admins) byEmail[a.email] = a.id;

  const authorMap: Record<AuthorKey, string | undefined> = {
    admin: byEmail["admin@aspcs.patna.ac.in"],
    office: byEmail["office@aspcs.patna.ac.in"],
    editor: byEmail["editor@aspcs.patna.ac.in"],
  };

  if (!authorMap.admin || !authorMap.office || !authorMap.editor) {
    console.warn(
      "[seed:additional] Expected seeded admin users not found -- skipping additional blog post seed. " +
        "Run the main seed first (npm run seed) so admin_users is populated."
    );
    return;
  }

  const slugExists = db.prepare("SELECT 1 FROM blog_posts WHERE slug = ?");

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

  const now = Date.now();
  const iso = (offsetDays: number) => new Date(now - offsetDays * 86400000).toISOString();

  const insertMany = db.transaction((rows: AdditionalPostSeed[]) => {
    let inserted = 0;
    for (const p of rows) {
      if (slugExists.get(p.slug)) {
        continue; // already present from a previous run -- idempotent skip
      }

      const authorId = authorMap[p.authorKey] as string;

      insertBlog.run({
        id: uuid(),
        title: p.title,
        slug: p.slug,
        excerpt: p.excerpt,
        content: p.content,
        html_content: p.content,
        category: p.category,
        author_id: authorId,
        cover_image: p.coverImage || null,
        tags: JSON.stringify(p.tags ?? []),
        status: p.status,
        featured: p.featured ? 1 : 0,
        views: p.views,
        reading_time: computeReadingTime(p.content),
        published_at: p.publishedOffsetDays === null ? null : iso(p.publishedOffsetDays),
        created_at: iso(p.createdOffsetDays),
        updated_at: iso(p.updatedOffsetDays),
        seo_title: p.seoTitle,
        seo_description: p.seoDescription,
        seo_keywords: JSON.stringify(p.seoKeywords ?? []),
      });
      inserted++;
    }
    return inserted;
  });

  const insertedCount = insertMany(ADDITIONAL_POSTS);
  const skipped = ADDITIONAL_POSTS.length - insertedCount;
  console.log(
    `[seed:additional] Inserted ${insertedCount} new blog post(s)` +
      (skipped > 0 ? ` (skipped ${skipped} already present).` : ".")
  );
}
