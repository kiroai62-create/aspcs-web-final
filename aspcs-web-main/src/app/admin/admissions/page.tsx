"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Eye, X, Phone, Mail, GraduationCap, ChevronDown, Loader2, Trash2, RefreshCw, MapPin, School, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { api, errorMessage, toArray, unwrapData } from "@/lib/api";
import toast from "react-hot-toast";

type Status = "PENDING" | "CONTACTED" | "SHORTLISTED" | "ADMITTED" | "REJECTED";
type Inquiry = {
  id: string; studentName: string; gradeApplying: string; dateOfBirth?: string;
  parentName: string; parentEmail: string; parentPhone: string; previousSchool?: string;
  status: Status; submittedAt: string; message?: string; address?: string; adminNotes?: string;
};

const statusColors: Record<Status, string> = {
  PENDING:     "bg-amber-500/15 text-amber-400 border-amber-500/30",
  CONTACTED:   "bg-blue-500/15 text-blue-400 border-blue-500/30",
  SHORTLISTED: "bg-violet-500/15 text-violet-400 border-violet-500/30",
  ADMITTED:    "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  REJECTED:    "bg-red-500/15 text-red-400 border-red-500/30",
};
const statuses: Status[] = ["PENDING", "CONTACTED", "SHORTLISTED", "ADMITTED", "REJECTED"];
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "-");

function DetailModal({ inquiry, onClose, onSaved }: { inquiry: Inquiry; onClose: () => void; onSaved: () => void }) {
  const [status, setStatus] = useState<Status>(inquiry.status);
  const [notes, setNotes] = useState(inquiry.adminNotes ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api.patch(`/admissions/${inquiry.id}/status`, { status, adminNotes: notes });
      toast.success("Inquiry updated");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err, "Update failed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.95, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-brand-crimson/20 bg-brand-black p-6 shadow-glass">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-white">Inquiry Details</h3>
          <button onClick={onClose} aria-label="Close" className="text-brand-slate hover:text-white"><X size={18} /></button>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl bg-white/5 p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-brand-slate">Student</p>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-crimson/20 font-bold text-brand-crimson">
                {inquiry.studentName.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-white">{inquiry.studentName}</p>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-slate">
                  <span className="flex items-center gap-1"><GraduationCap size={11} />{inquiry.gradeApplying}</span>
                  {inquiry.dateOfBirth && <span className="flex items-center gap-1"><Calendar size={11} />DOB {fmtDate(inquiry.dateOfBirth)}</span>}
                </p>
              </div>
            </div>
            {inquiry.previousSchool && (
              <p className="mt-3 flex items-center gap-2 text-xs text-brand-slate"><School size={12} />Previous: {inquiry.previousSchool}</p>
            )}
          </div>

          <div className="rounded-xl bg-white/5 p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-brand-slate">Parent / Guardian</p>
            <p className="mb-2 font-semibold text-white">{inquiry.parentName}</p>
            <a href={`tel:${inquiry.parentPhone}`} className="flex items-center gap-2 text-sm text-brand-slate hover:text-brand-gold">
              <Phone size={13} />{inquiry.parentPhone}
            </a>
            {inquiry.parentEmail && (
              <a href={`mailto:${inquiry.parentEmail}`} className="mt-1 flex items-center gap-2 break-all text-sm text-brand-slate hover:text-brand-gold">
                <Mail size={13} className="shrink-0" />{inquiry.parentEmail}
              </a>
            )}
            {inquiry.address && <p className="mt-1 flex items-start gap-2 text-sm text-brand-slate"><MapPin size={13} className="mt-0.5 shrink-0" />{inquiry.address}</p>}
          </div>

          {inquiry.message && (
            <div className="rounded-xl bg-white/5 p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-brand-slate">Message</p>
              <p className="whitespace-pre-line text-sm text-white/80">{inquiry.message}</p>
            </div>
          )}

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-brand-slate">Status</p>
            <div className="relative">
              <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-brand-slate" />
              <select data-theme="dark-select" value={status} onChange={(e) => setStatus(e.target.value as Status)}
                className="w-full appearance-none rounded-xl border border-white/10 bg-brand-black px-4 py-3 text-sm text-white outline-none focus:border-brand-crimson/50">
                {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-brand-slate">Office Notes</p>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="Called on…, visit scheduled for…"
              className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-brand-crimson/50" />
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <button onClick={onClose} className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm text-brand-slate hover:text-white">Cancel</button>
          <button onClick={save} disabled={saving} className="btn-primary flex-1 justify-center py-2.5 text-sm">
            {saving && <Loader2 size={15} className="animate-spin" />} Save
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function AdminAdmissionsPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [filterStatus, setFilter] = useState<Status | "ALL">("ALL");
  const [selected, setSelected] = useState<Inquiry | null>(null);

  // Debounce the search box so we don't hit the API on every keystroke.
  useEffect(() => { const t = setTimeout(() => setQuery(search.trim()), 300); return () => clearTimeout(t); }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ size: "200", sort: "submittedAt,desc" });
      if (filterStatus !== "ALL") q.set("status", filterStatus);
      if (query) q.set("search", query);
      const [list, st] = await Promise.all([api.get(`/admissions?${q}`), api.get("/admissions/stats")]);
      setInquiries(toArray<Inquiry>(list));
      setStats(unwrapData<Record<string, number>>(st) ?? {});
    } catch (err) {
      toast.error(errorMessage(err, "Failed to load inquiries"));
    } finally {
      setLoading(false);
    }
  }, [filterStatus, query]);

  useEffect(() => { load(); }, [load]);

  const remove = async (inq: Inquiry) => {
    if (!confirm(`Delete the inquiry for ${inq.studentName}? This cannot be undone.`)) return;
    try { await api.delete(`/admissions/${inq.id}`); toast.success("Inquiry deleted"); load(); }
    catch (err) { toast.error(errorMessage(err, "Delete failed")); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Admissions</h1>
          <p className="mt-1 text-sm text-brand-slate">{stats.total ?? 0} total inquiries from the website</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-brand-slate hover:text-white">
          <RefreshCw size={14} className={cn(loading && "animate-spin")} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {statuses.map((s) => (
          <button key={s} onClick={() => setFilter(filterStatus === s ? "ALL" : s)}
            className={cn("rounded-xl border p-3 text-left transition-all",
              filterStatus === s ? statusColors[s] : "border-white/8 bg-white/3 hover:bg-white/5")}>
            <p className="text-xs text-brand-slate">{s}</p>
            <p className="font-display text-2xl font-bold text-white">{stats[s.toLowerCase()] ?? 0}</p>
          </button>
        ))}
      </div>

      <div className="relative max-w-sm">
        <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-slate" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student, parent or phone..."
          className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/25 outline-none focus:border-brand-crimson/50" />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/8">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-white/8 bg-white/3">
              {["Student", "Class", "Parent", "Phone", "Date", "Status", ""].map((h) => (
                <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-brand-slate">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!loading && inquiries.map((inq) => (
              <tr key={inq.id} className="border-b border-white/5 transition-colors hover:bg-white/3">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-crimson/20 text-xs font-bold text-brand-crimson">
                      {inq.studentName.charAt(0)}
                    </div>
                    <span className="font-medium text-white">{inq.studentName}</span>
                  </div>
                </td>
                <td className="px-5 py-4 text-brand-slate">{inq.gradeApplying}</td>
                <td className="px-5 py-4 text-brand-slate">{inq.parentName}</td>
                <td className="px-5 py-4 text-brand-slate"><a href={`tel:${inq.parentPhone}`} className="hover:text-brand-gold">{inq.parentPhone}</a></td>
                <td className="whitespace-nowrap px-5 py-4 text-brand-slate">{fmtDate(inq.submittedAt)}</td>
                <td className="px-5 py-4">
                  <span className={cn("rounded-full border px-2.5 py-0.5 text-[10px] font-semibold", statusColors[inq.status])}>{inq.status}</span>
                </td>
                <td className="px-5 py-4">
                  <div className="flex gap-1">
                    <button onClick={() => setSelected(inq)} title="View & update" className="rounded-lg p-1.5 text-brand-slate hover:bg-white/5 hover:text-white"><Eye size={15} /></button>
                    <button onClick={() => remove(inq)} title="Delete" className="rounded-lg p-1.5 text-brand-slate hover:bg-white/5 hover:text-red-400"><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && <div className="flex justify-center py-16"><Loader2 className="animate-spin text-brand-crimson" size={24} /></div>}
        {!loading && inquiries.length === 0 && (
          <div className="py-16 text-center text-brand-slate">
            {query || filterStatus !== "ALL" ? "No inquiries match your filters." : "No admission inquiries yet. Submissions from the website's Admissions form appear here."}
          </div>
        )}
      </div>

      <AnimatePresence>
        {selected && <DetailModal inquiry={selected} onClose={() => setSelected(null)} onSaved={load} />}
      </AnimatePresence>
    </div>
  );
}
