"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  Loader2,
  Eye,
  EyeOff,
  Upload,
  Star,
  Clock,
  TrendingUp,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api, toArray, uploadImage } from "@/lib/api";
import toast from "react-hot-toast";
import RichTextEditor from "@/components/admin/RichTextEditor";
import type { BlogPost, BlogCategory, BlogStatus } from "@/types";

const CATEGORIES: BlogCategory[] = [
  "SCHOOL_NEWS",
  "EDUCATION",
  "ACHIEVEMENTS",
  "TIPS_ADVICE",
  "ANNOUNCEMENTS",
  "EVENTS_HIGHLIGHTS",
  "ACADEMICS",
  "PARENTING",
];

const STATUS_OPTIONS: BlogStatus[] = ["DRAFT", "PUBLISHED", "ARCHIVED"];

function BlogModal({
  blog,
  onClose,
  onSaved,
}: {
  blog?: BlogPost | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    title: blog?.title ?? "",
    slug: blog?.slug ?? "",
    excerpt: blog?.excerpt ?? "",
    content: blog?.content ?? "",
    category: blog?.category ?? ("SCHOOL_NEWS" as BlogCategory),
    coverImage: blog?.coverImage ?? "",
    tags: blog?.tags?.join(", ") ?? "",
    status: blog?.status ?? ("DRAFT" as BlogStatus),
    featured: blog?.featured ?? false,
    seoTitle: blog?.seoTitle ?? "",
    seoDescription: blog?.seoDescription ?? "",
    seoKeywords: blog?.seoKeywords?.join(", ") ?? "",
  });

  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Auto-generate slug from title
  useEffect(() => {
    if (!blog && form.title) {
      const slug = form.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      setForm((f) => ({ ...f, slug }));
    }
  }, [form.title, blog]);

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const url = await uploadImage(file, "aspcs/blog");
      setForm((f) => ({ ...f, coverImage: url }));
      toast.success("Cover image uploaded!");
    } catch {
      toast.error("Image upload failed");
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (!form.slug.trim()) {
      toast.error("Slug is required");
      return;
    }
    if (!form.excerpt.trim()) {
      toast.error("Excerpt is required");
      return;
    }
    if (!form.content.trim()) {
      toast.error("Content is required");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        seoKeywords: form.seoKeywords.split(",").map((k) => k.trim()).filter(Boolean),
      };

      if (blog?.id) {
        await api.put(`/blog/${blog.id}`, payload);
        toast.success("Blog updated!");
      } else {
        await api.post("/blog", payload);
        toast.success("Blog created!");
      }
      onSaved();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.95 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-brand-crimson/20 bg-brand-black shadow-glass"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 p-6">
          <h3 className="font-display text-lg font-bold text-white">
            {blog ? "Edit Blog Post" : "New Blog Post"}
          </h3>
          <button onClick={onClose} className="text-brand-slate hover:text-white">
            <X size={18} />
          </button>
        </div>

        {/* Body - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-5">
            {/* Title & Slug */}
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-white/70">
                  Title <span className="text-brand-gold">*</span>
                </label>
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Blog post title"
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-brand-crimson/50"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-white/70">
                  Slug <span className="text-brand-gold">*</span>
                </label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="url-friendly-slug"
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-brand-crimson/50"
                />
              </div>
            </div>

            {/* Excerpt */}
            <div>
              <label className="mb-1 block text-xs font-medium text-white/70">
                Excerpt <span className="text-brand-gold">*</span>
              </label>
              <textarea
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                rows={2}
                placeholder="Short description (shown in blog cards)"
                className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-brand-crimson/50"
              />
            </div>

            {/* Content Editor */}
            <div>
              <label className="mb-1 block text-xs font-medium text-white/70">
                Content <span className="text-brand-gold">*</span>
              </label>
              <RichTextEditor
                value={form.content}
                onChange={(content) => setForm({ ...form, content })}
              />
            </div>

            {/* Category & Status */}
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-white/70">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as BlogCategory })}
                  className="w-full rounded-xl border border-white/10 bg-brand-black px-4 py-2.5 text-sm text-white outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-white/70">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as BlogStatus })}
                  className="w-full rounded-xl border border-white/10 bg-brand-black px-4 py-2.5 text-sm text-white outline-none"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Cover Image */}
            <div>
              <label className="mb-1 block text-xs font-medium text-white/70">Cover Image</label>
              <div className="flex gap-2">
                <input
                  value={form.coverImage}
                  onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                  placeholder="Image URL or upload →"
                  className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-brand-crimson/50"
                />
                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2.5 text-xs text-brand-slate hover:text-white",
                    uploadingImg && "pointer-events-none opacity-50"
                  )}
                >
                  {uploadingImg ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                  {uploadingImg ? "..." : "Upload"}
                  <input type="file" accept="image/*" className="hidden" onChange={handleImage} />
                </label>
              </div>
              {form.coverImage && (
                <img
                  src={form.coverImage}
                  alt="preview"
                  className="mt-2 h-32 w-full rounded-lg object-cover opacity-80"
                />
              )}
            </div>

            {/* Tags */}
            <div>
              <label className="mb-1 block text-xs font-medium text-white/70">
                Tags <span className="text-xs text-white/50">(comma-separated)</span>
              </label>
              <input
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="education, school life, tips"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-brand-crimson/50"
              />
            </div>

            {/* SEO Section */}
            <div className="rounded-2xl border border-white/10 bg-white/3 p-4">
              <h4 className="mb-3 text-sm font-semibold text-white">SEO Settings</h4>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-white/70">SEO Title</label>
                  <input
                    value={form.seoTitle}
                    onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                    placeholder="Leave empty to use blog title"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-brand-crimson/50"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-white/70">
                    SEO Description
                  </label>
                  <textarea
                    value={form.seoDescription}
                    onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                    rows={2}
                    placeholder="Leave empty to use excerpt"
                    className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-brand-crimson/50"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-white/70">
                    SEO Keywords <span className="text-xs text-white/50">(comma-separated)</span>
                  </label>
                  <input
                    value={form.seoKeywords}
                    onChange={(e) => setForm({ ...form, seoKeywords: e.target.value })}
                    placeholder="keyword1, keyword2, keyword3"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-brand-crimson/50"
                  />
                </div>
              </div>
            </div>

            {/* Featured Toggle */}
            <div className="flex items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2">
                <div
                  onClick={() => setForm((f) => ({ ...f, featured: !f.featured }))}
                  className={cn(
                    "relative h-5 w-9 rounded-full transition-colors",
                    form.featured ? "bg-brand-crimson" : "bg-white/10"
                  )}
                >
                  <div
                    className={cn(
                      "absolute top-0 h-5 w-5 rounded-full bg-white shadow transition-transform",
                      form.featured ? "translate-x-4" : "translate-x-0"
                    )}
                  />
                </div>
                <span className="flex items-center gap-1.5 text-xs text-white/70">
                  <Star size={12} /> Mark as Featured
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 border-t border-white/10 p-6">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm text-brand-slate hover:text-white"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary flex-1 justify-center py-2.5 text-sm"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            {saving ? "Saving..." : blog ? "Update" : "Create"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function AdminBlogPage() {
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editBlog, setEditBlog] = useState<BlogPost | null>(null);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("ALL");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");

  const fetchBlogs = async () => {
    setLoading(true);
    try {
      // Try real API first
      try {
        const raw = await api.get<unknown>("/blog?size=100&sort=createdAt,desc");
        setBlogs(toArray<BlogPost>(raw));
      } catch (apiError) {
        // Fallback to mock data
        console.warn("API not available, using mock data");
        const { getMockBlogs } = await import("@/lib/mockBlogData");
        const mockData = getMockBlogs({ size: 100 });
        setBlogs(mockData.content as BlogPost[]);
      }
    } catch (err) {
      toast.error("Failed to load blogs");
      setBlogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlogs();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this blog post?")) return;
    try {
      await api.delete(`/blog/${id}`);
      toast.success("Deleted");
      fetchBlogs();
    } catch {
      toast.error("Delete failed");
    }
  };

  const togglePublish = async (blog: BlogPost) => {
    try {
      const newStatus = blog.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
      await api.patch(`/blog/${blog.id}`, { status: newStatus });
      toast.success(`Blog ${newStatus.toLowerCase()}`);
      fetchBlogs();
    } catch {
      toast.error("Update failed");
    }
  };

  const filtered = blogs.filter((b) => {
    const matchSearch = !search || b.title.toLowerCase().includes(search.toLowerCase());
    const matchCategory = filterCategory === "ALL" || b.category === filterCategory;
    const matchStatus = filterStatus === "ALL" || b.status === filterStatus;
    return matchSearch && matchCategory && matchStatus;
  });

  const stats = {
    total: blogs.length,
    published: blogs.filter((b) => b.status === "PUBLISHED").length,
    draft: blogs.filter((b) => b.status === "DRAFT").length,
    totalViews: blogs.reduce((sum, b) => sum + (b.views || 0), 0),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Blog Management</h1>
          <p className="mt-1 text-sm text-brand-slate">
            {stats.total} total · {stats.published} published · {stats.draft} drafts
          </p>
        </div>
        <button
          onClick={() => {
            setEditBlog(null);
            setModal(true);
          }}
          className="btn-primary py-2.5 text-sm"
        >
          <Plus size={16} /> New Blog Post
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/8 bg-white/3 p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-brand-crimson/20 p-2.5">
              <TrendingUp size={18} className="text-brand-crimson" />
            </div>
            <div>
              <p className="text-xs text-brand-slate">Total Posts</p>
              <p className="font-display text-xl font-bold text-white">{stats.total}</p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-white/8 bg-white/3 p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-green-500/20 p-2.5">
              <Eye size={18} className="text-green-400" />
            </div>
            <div>
              <p className="text-xs text-brand-slate">Published</p>
              <p className="font-display text-xl font-bold text-white">{stats.published}</p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-white/8 bg-white/3 p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-yellow-500/20 p-2.5">
              <Clock size={18} className="text-yellow-400" />
            </div>
            <div>
              <p className="text-xs text-brand-slate">Drafts</p>
              <p className="font-display text-xl font-bold text-white">{stats.draft}</p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-white/8 bg-white/3 p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-500/20 p-2.5">
              <TrendingUp size={18} className="text-blue-400" />
            </div>
            <div>
              <p className="text-xs text-brand-slate">Total Views</p>
              <p className="font-display text-xl font-bold text-white">{stats.totalViews}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-slate" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search blogs..."
            className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/25 outline-none focus:border-brand-crimson/50"
          />
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="rounded-xl border border-white/10 bg-brand-black px-4 py-2.5 text-sm text-white outline-none"
        >
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-xl border border-white/10 bg-brand-black px-4 py-2.5 text-sm text-white outline-none"
        >
          <option value="ALL">All Status</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-brand-crimson" />
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/8">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/8 bg-white/3">
                {["Title", "Category", "Status", "Views", "Date", ""].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-brand-slate"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((b, i) => (
                <motion.tr
                  key={b.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.02 }}
                  className="border-b border-white/5 hover:bg-white/3"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      {b.coverImage && (
                        <img
                          src={b.coverImage}
                          alt=""
                          className="h-10 w-16 rounded object-cover"
                        />
                      )}
                      <div>
                        <p className="font-semibold text-white">{b.title}</p>
                        <p className="text-[10px] text-brand-slate">/{b.slug}</p>
                        {b.featured && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-brand-gold">
                            <Star size={8} /> Featured
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[10px] text-brand-slate">
                      {b.category.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold",
                        b.status === "PUBLISHED"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : b.status === "DRAFT"
                            ? "border-yellow-200 bg-yellow-50 text-yellow-700"
                            : "border-gray-200 bg-gray-50 text-gray-600"
                      )}
                    >
                      {b.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="flex items-center gap-1 text-xs text-brand-slate">
                      <Eye size={12} /> {b.views || 0}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-brand-slate">
                    {new Date(b.createdAt).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex gap-2">
                      <button
                        onClick={() => togglePublish(b)}
                        className="rounded-lg p-1.5 text-brand-slate hover:text-brand-gold"
                        title={b.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                      >
                        {b.status === "PUBLISHED" ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                      <button
                        onClick={() => {
                          setEditBlog(b);
                          setModal(true);
                        }}
                        className="rounded-lg p-1.5 text-brand-slate hover:text-brand-gold"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(b.id)}
                        className="rounded-lg p-1.5 text-brand-slate hover:text-red-400"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-16 text-center text-brand-slate">
              {search || filterCategory !== "ALL" || filterStatus !== "ALL"
                ? "No blogs match your filters."
                : "No blog posts yet."}
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {modal && (
          <BlogModal
            blog={editBlog}
            onClose={() => {
              setModal(false);
              setEditBlog(null);
            }}
            onSaved={fetchBlogs}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
