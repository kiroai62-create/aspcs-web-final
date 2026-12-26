"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Save, Loader2, Lock, User, Server, CheckCircle2, XCircle } from "lucide-react";
import { useAuthStore, type AdminUser } from "@/store/authStore";
import { api, errorMessage, unwrapData } from "@/lib/api";
import toast from "react-hot-toast";

export default function AdminSettingsPage() {
  const user                          = useAuthStore((s) => s.user);
  const [name, setName]               = useState(user?.name ?? "");
  const [email, setEmail]             = useState(user?.email ?? "");
  const [currentPwd, setCurrentPwd]   = useState("");
  const [newPwd, setNewPwd]           = useState("");
  const [confirmPwd, setConfirmPwd]   = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd]     = useState(false);

  const setUser = useAuthStore((s) => s.setUser);
  const [channels, setChannels] = useState<{ email: boolean; whatsapp: boolean } | null>(null);
  const [apiOk, setApiOk] = useState<boolean | null>(null);

  useEffect(() => {
    api.get("/progress-reports/channels")
      .then((r) => { setChannels(unwrapData(r)); setApiOk(true); })
      .catch(() => setApiOk(false));
  }, []);

  const handleSaveProfile = async () => {
    if (name.trim().length < 2) { toast.error("Name must be at least 2 characters"); return; }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { toast.error("Enter a valid email"); return; }
    setSavingProfile(true);
    try {
      const res = await api.put("/auth/me", { name: name.trim(), email: email.trim() });
      const updated = unwrapData<AdminUser>(res);
      if (updated) setUser({ ...user!, ...updated });
      toast.success("Profile updated");
    } catch (err) {
      toast.error(errorMessage(err, "Update failed"));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPwd || !newPwd || !confirmPwd) {
      toast.error("All password fields are required");
      return;
    }
    if (newPwd !== confirmPwd) {
      toast.error("New passwords do not match");
      return;
    }
    if (newPwd.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setSavingPwd(true);
    try {
      await api.post("/auth/change-password", { currentPassword: currentPwd, newPassword: newPwd });
      toast.success("Password changed successfully");
      setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
    } catch (err) {
      toast.error(errorMessage(err, "Could not change password"));
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Settings</h1>
        <p className="mt-1 text-sm text-brand-slate">Manage your admin account settings</p>
      </div>

      {/* Profile */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-white/8 bg-white/3 p-6"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-crimson/15">
            <User size={16} className="text-brand-crimson" />
          </div>
          <h2 className="font-semibold text-white">Profile Information</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-white/80">Full Name</label>
            <input
              value={name} onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-brand-crimson/50 focus:ring-2 focus:ring-brand-crimson/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-white/80">Email Address</label>
            <input
              value={email} onChange={(e) => setEmail(e.target.value)}
              type="email"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-brand-crimson/50 focus:ring-2 focus:ring-brand-crimson/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-white/80">Role</label>
            <input
              value={user?.role ?? "ADMIN"} disabled
              className="w-full rounded-xl border border-white/5 bg-white/3 px-4 py-3 text-sm text-brand-slate cursor-not-allowed"
            />
          </div>
        </div>

        <button
          onClick={handleSaveProfile}
          disabled={savingProfile}
          className="btn-primary mt-5 py-2.5 text-sm"
        >
          {savingProfile ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
          {savingProfile ? "Saving..." : "Save Profile"}
        </button>
      </motion.div>

      {/* Password */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border border-white/8 bg-white/3 p-6"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-gold/15">
            <Lock size={16} className="text-brand-gold" />
          </div>
          <h2 className="font-semibold text-white">Change Password</h2>
        </div>

        <div className="space-y-4">
          {[
            { label: "Current Password",  value: currentPwd, setter: setCurrentPwd },
            { label: "New Password",      value: newPwd,     setter: setNewPwd },
            { label: "Confirm Password",  value: confirmPwd, setter: setConfirmPwd },
          ].map(({ label, value, setter }) => (
            <div key={label}>
              <label className="mb-1.5 block text-sm font-medium text-white/80">{label}</label>
              <input
                type="password" value={value}
                onChange={(e) => setter(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/20 outline-none focus:border-brand-crimson/50 focus:ring-2 focus:ring-brand-crimson/20"
              />
            </div>
          ))}
        </div>

        <button
          onClick={handleChangePassword}
          disabled={savingPwd}
          className="btn-primary mt-5 py-2.5 text-sm"
        >
          {savingPwd ? <Loader2 size={15} className="animate-spin" /> : <Lock size={15} />}
          {savingPwd ? "Updating..." : "Update Password"}
        </button>
      </motion.div>

      {/* System status */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-2xl border border-white/8 bg-white/3 p-6"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/15">
            <Server size={16} className="text-blue-400" />
          </div>
          <h2 className="font-semibold text-white">System Status</h2>
        </div>
        <div className="space-y-3">
          {[
            { label: "Backend API", ok: apiOk, desc: "Database, uploads and all admin features" },
            { label: "Email delivery", ok: channels?.email ?? (apiOk === false ? false : null), desc: "Progress reports to parents. Configure SMTP_* variables on the backend." },
            { label: "WhatsApp notifications", ok: channels?.whatsapp ?? (apiOk === false ? false : null), desc: "Configure WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID on the backend." },
          ].map((item) => (
            <div key={item.label} className="flex items-start justify-between gap-4 rounded-xl bg-white/3 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-white">{item.label}</p>
                <p className="text-xs text-brand-slate">{item.desc}</p>
              </div>
              {item.ok === null ? <Loader2 size={16} className="mt-0.5 shrink-0 animate-spin text-brand-slate" />
                : item.ok ? <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-400"><CheckCircle2 size={15} /> Active</span>
                : <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-amber-400"><XCircle size={15} /> Not set up</span>}
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
