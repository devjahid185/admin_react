import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api.js";
import Button from "../components/Button.jsx";
import { formatDateTime } from "../lib/formatters.js";

export default function ProfilePage({ token, onUnauthorized }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [sessions, setSessions] = useState([]);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaPassword, setMfaPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaSetup, setMfaSetup] = useState(null);
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [mfaError, setMfaError] = useState("");
  const [mfaMessage, setMfaMessage] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await apiRequest("/admin/profile", { token });
        setMfaEnabled(Boolean(data?.mfa_enabled_at));
        setForm((prev) => ({
          ...prev,
          name: data?.name || "",
          email: data?.email || "",
          password: "",
        }));
        const sessionData = await apiRequest("/admin/profile/sessions", { token });
        setSessions(sessionData.sessions || []);
      } catch (err) {
        setError(err.message || "Unable to load profile.");
        if (err.message?.toLowerCase().includes("forbidden")) {
          onUnauthorized?.();
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token, onUnauthorized]);

  const update = async () => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = {
        name: form.name,
        email: form.email,
      };
      if (form.password?.trim()) {
        payload.password = form.password.trim();
      }
      const res = await apiRequest("/admin/profile", { method: "POST", token, body: payload });
      setSuccess(res?.message || "Profile updated.");
      setForm((prev) => ({ ...prev, password: "" }));
    } catch (err) {
      setError(err.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const revokeSession = async (sessionId) => {
    setError("");
    try {
      await apiRequest(`/admin/profile/sessions/${sessionId}`, { method: "DELETE", token });
      setSessions((current) => current.filter((item) => item.id !== sessionId));
    } catch (err) { setError(err.message || "Session could not be revoked."); }
  };

  const changeMfa = async (action) => {
    setMfaError(""); setMfaMessage(""); setSaving(true);
    try {
      const body = action === "confirm" ? { code: mfaCode.trim() } : { password: mfaPassword, code: mfaCode.trim() };
      const data = await apiRequest(`/admin/profile/mfa/${action}`, { method: "POST", token, body });
      if (action === "setup") setMfaSetup(data);
      if (action === "confirm") { setMfaEnabled(true); setMfaSetup(null); setRecoveryCodes(data.recovery_codes || []); }
      if (action === "disable") { setMfaEnabled(false); setMfaSetup(null); setRecoveryCodes([]); }
      setMfaPassword(""); setMfaCode("");
      setMfaMessage(action === "setup" ? "Key যোগ করার পর authenticator app-এর ৬ সংখ্যার code লিখুন।" : data.message || "Updated.");
    } catch (err) { setMfaError(err.message || "Authenticator could not be updated."); }
    finally { setSaving(false); }
  };

  const copyMfaKey = async () => {
    try {
      await navigator.clipboard.writeText(mfaSetup.secret);
      setMfaMessage("Key কপি হয়েছে। Authenticator app-এ সেটি যোগ করুন।");
    } catch {
      setMfaError("কপি করা যায়নি। উপরের key চেপে ধরে কপি করুন।");
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[16px] border border-[#dfe6ef] bg-white shadow-sm p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#101827]">Admin profile</h2>
            <p className="text-sm text-[#64748b]">Update your account details safely.</p>
          </div>
        </div>

        {loading ? (
          <div className="py-8 text-sm text-[#64748b]">Loading profile...</div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-[#64748b]">Full name</label>
              <input
                className="mt-2 w-full rounded-[14px] border border-[#dfe6ef] px-3 py-2 text-sm"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#64748b]">Email</label>
              <input
                className="mt-2 w-full rounded-[14px] border border-[#dfe6ef] px-3 py-2 text-sm"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#64748b]">New password</label>
              <input
                type="password"
                className="mt-2 w-full rounded-[14px] border border-[#dfe6ef] px-3 py-2 text-sm"
                placeholder="Leave blank to keep unchanged"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              />
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button onClick={update} disabled={saving || loading}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
          {success && <span className="text-xs text-emerald-600">{success}</span>}
          {error && <span className="text-xs text-red-600">{error}</span>}
        </div>
      </div>
      <div className="rounded-[16px] border border-[#dfe6ef] bg-white p-6 shadow-sm">
        <h3 className="text-lg font-bold text-[#101827]">Two-step verification</h3>
        <p className="mt-1 text-sm text-[#64748b]">{mfaEnabled ? "Authenticator চালু আছে।" : "Authenticator app দিয়ে account আরও সুরক্ষিত করুন।"}</p>
        {mfaError && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{mfaError}</p>}
        {mfaMessage && <p role="status" className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{mfaMessage}</p>}
        {mfaSetup && <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
          <p className="font-semibold">Authenticator app-এ Add account → Enter setup key বেছে নিন। Account name হিসেবে Bholavashi লিখুন এবং নিচের key যোগ করুন।</p>
          <p className="mt-2 break-all font-mono select-all">{mfaSetup.secret}</p>
          <button type="button" onClick={copyMfaKey} className="mt-2 rounded-lg border border-amber-300 bg-white px-3 py-2 font-semibold text-slate-800">Copy key</button>
          <p className="mt-2 text-xs text-slate-600">Type: time-based · ৬ সংখ্যার code প্রতি ৩০ সেকেন্ডে বদলাবে। ফোনের সময় Automatic রাখুন।</p>
        </div>}
        {!!recoveryCodes.length && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm">
          <p className="font-semibold text-red-800">এই recovery code গুলো এখনই নিরাপদ জায়গায় রাখুন। পরে আর দেখানো হবে না। প্রতিটি একবার ব্যবহার করা যাবে।</p>
          <div className="mt-2 grid grid-cols-2 gap-1 font-mono select-all">{recoveryCodes.map((code) => <span key={code}>{code}</span>)}</div>
        </div>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {!mfaSetup && <input type="password" autoComplete="current-password" aria-label="Current password for two-step verification" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" placeholder="Current password" value={mfaPassword} onChange={(e) => setMfaPassword(e.target.value)} />}
          {(mfaSetup || mfaEnabled) && <input inputMode={mfaSetup ? "numeric" : "text"} autoComplete="one-time-code" aria-label="Authenticator or recovery code" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" placeholder={mfaSetup ? "Authenticator app-এর ৬ সংখ্যার code" : "6-digit or recovery code"} value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} />}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {!mfaEnabled && !mfaSetup && <Button disabled={saving || !mfaPassword} onClick={() => changeMfa("setup")}>Set up authenticator</Button>}
          {mfaSetup && <Button disabled={saving || !/^\d{6}$/.test(mfaCode.trim())} onClick={() => changeMfa("confirm")}>Verify and enable</Button>}
          {mfaEnabled && <Button variant="ghost" disabled={saving || !mfaPassword || !mfaCode} onClick={() => changeMfa("disable")}>Disable authenticator</Button>}
        </div>
      </div>
      <div className="rounded-[16px] border border-[#dfe6ef] bg-white p-6 shadow-sm">
        <h3 className="text-lg font-bold text-[#101827]">Login sessions</h3>
        <p className="mt-1 text-sm text-[#64748b]">অন্য ডিভাইসের login এখান থেকে বন্ধ করতে পারবেন।</p>
        {sessions.map((item) => <div key={item.id} className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
          <div><p className="text-sm font-bold">{item.name} {item.is_current ? "· This device" : ""}</p>
            <p className="text-xs text-slate-500">Last used: {item.last_used_at ? formatDateTime(item.last_used_at) : "Not yet"}</p></div>
          {!item.is_current && <Button variant="ghost" onClick={() => revokeSession(item.id)}>Log out</Button>}
        </div>)}
        {!loading && !sessions.length && <p className="mt-4 text-sm text-slate-500">No sessions found.</p>}
      </div>
    </div>
  );
}



