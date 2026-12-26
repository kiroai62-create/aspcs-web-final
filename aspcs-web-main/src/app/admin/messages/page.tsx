"use client";

import { useCallback, useEffect, useState } from "react";
import { Inbox, Loader2, Mail, Phone, RefreshCw, Trash2, Check } from "lucide-react";
import { api, errorMessage, toArray } from "@/lib/api";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

interface Message { id: string; name: string; email: string; phone?: string; subject: string; message: string; status: string; createdAt: string; }
const FILTERS = ["ALL", "NEW", "READ", "REPLIED", "ARCHIVED"];
const COLORS: Record<string, string> = {
  NEW: "bg-brand-crimson/15 text-red-300 border-brand-crimson/30",
  READ: "bg-white/5 text-brand-slate border-white/10",
  REPLIED: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  ARCHIVED: "bg-white/5 text-white/40 border-white/10",
};

export default function MessagesPage() {
  const [items, setItems] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setItems(toArray<Message>(await api.get(`/contact?size=200${filter !== "ALL" ? `&status=${filter}` : ""}`))); }
    catch (err) { toast.error(errorMessage(err, "Failed to load messages")); }
    finally { setLoading(false); }
  }, [filter]);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (m: Message, status: string) => {
    try { await api.patch(`/contact/${m.id}/status`, { status }); setItems((xs) => xs.map((x) => (x.id === m.id ? { ...x, status } : x))); }
    catch (err) { toast.error(errorMessage(err, "Update failed")); }
  };
  const toggle = (m: Message) => {
    setOpen(open === m.id ? null : m.id);
    if (m.status === "NEW") setStatus(m, "READ");
  };
  const remove = async (m: Message) => {
    if (!confirm(`Delete the message from ${m.name}?`)) return;
    try { await api.delete(`/contact/${m.id}`); setItems((xs) => xs.filter((x) => x.id !== m.id)); toast.success("Deleted"); }
    catch (err) { toast.error(errorMessage(err, "Delete failed")); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Messages</h1>
          <p className="mt-1 text-sm text-brand-slate">Enquiries sent from the website&apos;s Contact page</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-brand-slate hover:text-white">
          <RefreshCw size={14} className={cn(loading && "animate-spin")} /> Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={cn("rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
              filter === f ? "bg-brand-crimson text-white" : "bg-white/5 text-brand-slate hover:bg-white/10")}>
            {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-crimson" size={24} /></div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-white/8 py-16 text-center text-brand-slate">
          <Inbox size={32} className="mb-3 opacity-50" /> No messages here.
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((m) => (
            <div key={m.id} className={cn("rounded-2xl border bg-white/3 transition-colors", m.status === "NEW" ? "border-brand-crimson/30" : "border-white/8")}>
              <button onClick={() => toggle(m)} className="flex w-full flex-wrap items-center gap-3 px-5 py-4 text-left">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-crimson/20 text-sm font-bold text-brand-crimson">
                  {m.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={cn("truncate text-sm text-white", m.status === "NEW" && "font-bold")}>{m.subject}</p>
                  <p className="truncate text-xs text-brand-slate">{m.name} · {m.email}</p>
                </div>
                <span className={cn("rounded-full border px-2.5 py-0.5 text-[10px] font-semibold", COLORS[m.status])}>{m.status}</span>
                <span className="text-xs text-brand-slate">{new Date(m.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
              </button>
              {open === m.id && (
                <div className="border-t border-white/5 px-5 py-4">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-white/80">{m.message}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a href={`mailto:${m.email}?subject=${encodeURIComponent("Re: " + m.subject)}`} onClick={() => setStatus(m, "REPLIED")}
                      className="flex items-center gap-1.5 rounded-xl bg-brand-crimson px-3 py-2 text-xs font-semibold text-white hover:bg-brand-maroon-light">
                      <Mail size={13} /> Reply by email
                    </a>
                    {m.phone && (
                      <a href={`tel:${m.phone}`} className="flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs text-brand-slate hover:text-white">
                        <Phone size={13} /> {m.phone}
                      </a>
                    )}
                    {m.status !== "REPLIED" && (
                      <button onClick={() => setStatus(m, "REPLIED")} className="flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs text-brand-slate hover:text-white">
                        <Check size={13} /> Mark replied
                      </button>
                    )}
                    {m.status !== "ARCHIVED" && (
                      <button onClick={() => setStatus(m, "ARCHIVED")} className="rounded-xl border border-white/10 px-3 py-2 text-xs text-brand-slate hover:text-white">Archive</button>
                    )}
                    <button onClick={() => remove(m)} className="ml-auto flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs text-brand-slate hover:text-red-400">
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
