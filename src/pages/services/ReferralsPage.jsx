import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api.js";

const blank = {
  name: "ভোলাবাসী বন্ধু আমন্ত্রণ", is_active: false,
  invitee_reward: "", inviter_reward: "", minimum_order: "",
  budget: "", max_referrals_per_user: "", reward_expiry_days: "30",
  starts_at: "", ends_at: "",
};

const money = (value) => `৳${Number(value || 0).toLocaleString("bn-BD", { maximumFractionDigits: 2 })}`;
const date = (value) => value ? new Date(value).toLocaleDateString("bn-BD") : "—";
const status = { joined: "সাইন আপ করেছেন", qualified: "প্রথম অর্ডার সম্পন্ন", ineligible: "শর্ত পূরণ হয়নি", reversed: "বাতিল", issued: "প্রস্তুত", review_required: "পর্যালোচনা প্রয়োজন" };

export default function ReferralsPage({ token }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  const load = async (nextPage = page) => {
    try {
      const result = await apiRequest(`/admin/referrals?page=${nextPage}`, { token });
      setData(result);
      setPage(nextPage);
    } catch (err) { setError(err.message || "তথ্য লোড করা যাচ্ছে না।"); }
  };

  useEffect(() => { load(1); }, [token]);

  const edit = (campaign) => {
    setEditingId(campaign.id);
    setForm({ ...blank, ...campaign,
      starts_at: campaign.starts_at ? campaign.starts_at.slice(0, 16) : "",
      ends_at: campaign.ends_at ? campaign.ends_at.slice(0, 16) : "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true); setError("");
    const body = {
      ...form,
      invitee_reward: Number(form.invitee_reward || 0),
      inviter_reward: Number(form.inviter_reward || 0),
      minimum_order: Number(form.minimum_order || 0),
      reward_expiry_days: Number(form.reward_expiry_days || 30),
      budget: form.budget === "" ? null : Number(form.budget),
      max_referrals_per_user: form.max_referrals_per_user === "" ? null : Number(form.max_referrals_per_user),
      starts_at: form.starts_at || null,
      ends_at: form.ends_at || null,
    };
    try {
      await apiRequest(editingId ? `/admin/referrals/campaigns/${editingId}` : "/admin/referrals/campaigns", { method: editingId ? "PUT" : "POST", token, body });
      setEditingId(null); setForm(blank); await load(1);
    } catch (err) { setError(err.message || "সেভ করা যায়নি।"); }
    finally { setBusy(false); }
  };

  const stats = data?.stats || {};
  const campaigns = data?.campaigns || [];
  const referrals = data?.referrals?.data || [];
  const rewards = data?.rewards || [];
  const field = (label, name, type = "number", hint = "") => (
    <label className="block text-sm font-semibold text-slate-700" key={name}>
      {label}
      <input className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-[#ee0012]" type={type} step={type === "number" ? "0.01" : undefined} min={type === "number" ? "0" : undefined} value={form[name] ?? ""} onChange={e => setForm(prev => ({ ...prev, [name]: e.target.value }))} placeholder={hint} />
    </label>
  );

  return <div className="space-y-6 pb-12">
    <div className="rounded-3xl border border-[#f2d3d5] border-l-4 border-l-[#ee0012] bg-white p-6 text-[#101827] shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-[#ee0012]">Growth / Referrals</p>
      <h2 className="mt-2 text-2xl font-black">বন্ধু আমন্ত্রণ ক্যাম্পেইন</h2>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">প্রথম যোগ্য food order delivered হলে inviter reward চালু হবে। প্রতিটি reward নির্দিষ্ট অ্যাকাউন্ট ও অর্ডারের সঙ্গে যুক্ত থাকবে।</p>
    </div>

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {[["আমন্ত্রিত", stats.joined], ["সম্পন্ন", stats.qualified], ["অপেক্ষমাণ", stats.pending], ["ইস্যু করা", money(stats.issued_amount)], ["ব্যবহৃত", money(stats.used_amount)]].map(([label, value]) =>
        <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-black text-slate-900">{value ?? 0}</p></div>
      )}
    </div>

    <form onSubmit={save} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-black text-slate-900">{editingId ? "ক্যাম্পেইন সম্পাদনা" : "নতুন ক্যাম্পেইন"}</h3><p className="text-sm text-slate-500">পরিমাণ, বাজেট ও শর্ত আপনি সেট করবেন। প্রথমে সব campaign বন্ধ থাকে।</p></div><label className="flex items-center gap-2 rounded-full bg-red-50 px-4 py-2 text-sm font-bold text-red-800"><input type="checkbox" checked={Boolean(form.is_active)} onChange={e => setForm(prev => ({ ...prev, is_active: e.target.checked }))} /> চালু</label></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {field("ক্যাম্পেইনের নাম", "name", "text")}
        {field("নতুন বন্ধুর প্রথম অর্ডারের ছাড় (৳)", "invitee_reward")}
        {field("আমন্ত্রণকারীর রিওয়ার্ড (৳)", "inviter_reward")}
        {field("প্রথম অর্ডারের সর্বনিম্ন মূল্য (৳)", "minimum_order")}
        {field("মোট রিওয়ার্ড বাজেট (৳, ঐচ্ছিক)", "budget")}
        {field("একজন সর্বোচ্চ কতজনকে আমন্ত্রণ করবেন", "max_referrals_per_user")}
        {field("রিওয়ার্ডের মেয়াদ (দিন)", "reward_expiry_days")}
        {field("শুরু", "starts_at", "datetime-local")}
        {field("শেষ", "ends_at", "datetime-local")}
      </div>
      <p className="mt-4 text-xs text-slate-500">কোনো user আমন্ত্রিত হওয়ার পর ওই campaign-এর reward-এর পরিমাণ বদলানো যাবে না। নতুন অফারের জন্য নতুন campaign তৈরি করুন।</p>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="mt-5 flex gap-3"><button disabled={busy} className="rounded-xl bg-[#ee0012] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "সেভ হচ্ছে…" : "ক্যাম্পেইন সেভ করুন"}</button>{editingId && <button type="button" className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold" onClick={() => { setEditingId(null); setForm(blank); }}>বাতিল</button>}</div>
    </form>

    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"><h3 className="mb-4 text-lg font-black">ক্যাম্পেইনসমূহ</h3><div className="grid gap-3 md:grid-cols-2">{campaigns.map(c => <div key={c.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-2"><div><b>{c.name}</b><p className="mt-1 text-xs text-slate-500">বন্ধু {money(c.invitee_reward)} · আমন্ত্রণকারী {money(c.inviter_reward)} · সর্বনিম্ন {money(c.minimum_order)}</p></div><span className={`rounded-full px-2 py-1 text-xs font-bold ${c.is_active ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-500"}`}>{c.is_active ? "চালু" : "বন্ধ"}</span></div><button onClick={() => edit(c)} className="mt-4 text-sm font-bold text-[#ee0012]">সেটিংস পরিবর্তন করুন →</button></div>)}</div></section>

    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"><div className="p-5"><h3 className="text-lg font-black">আমন্ত্রণ ও অর্ডার</h3><p className="text-sm text-slate-500">প্রতিটি আমন্ত্রণের signup ও প্রথম delivered order-এর হিসাব</p></div><div className="overflow-x-auto"><table className="min-w-[780px] w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr>{["আমন্ত্রণকারী", "নতুন বন্ধু", "অবস্থা", "প্রথম অর্ডার", "যোগ দিয়েছেন"].map(x => <th key={x} className="px-5 py-3">{x}</th>)}</tr></thead><tbody>{referrals.map(r => <tr key={r.id} className="border-t border-slate-100"><td className="px-5 py-3"><b>{r.inviter_name}</b><small className="block text-slate-500">{r.inviter_phone}</small></td><td className="px-5 py-3"><b>{r.invitee_name}</b><small className="block text-slate-500">{r.invitee_phone}</small></td><td className="px-5 py-3">{status[r.status] || r.status}</td><td className="px-5 py-3">{r.qualifying_order_id || "—"}</td><td className="px-5 py-3">{date(r.created_at)}</td></tr>)}</tbody></table>{!referrals.length && <p className="p-6 text-center text-slate-500">এখনো কেউ আমন্ত্রিত হননি।</p>}</div><div className="flex justify-end gap-2 p-4"><button disabled={page <= 1} onClick={() => load(page - 1)} className="rounded-lg border px-3 py-1.5 disabled:opacity-40">আগের</button><span className="px-2 py-1.5">{page}</span><button disabled={!data?.referrals?.next_page_url} onClick={() => load(page + 1)} className="rounded-lg border px-3 py-1.5 disabled:opacity-40">পরের</button></div></section>

    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"><div className="p-5"><h3 className="text-lg font-black">রিওয়ার্ড লেজার</h3><p className="text-sm text-slate-500">কার নামে কত ছাড়, coupon ব্যবহার ও মেয়াদ</p></div><div className="overflow-x-auto"><table className="min-w-[700px] w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr>{["ব্যবহারকারী", "ধরন", "পরিমাণ", "অবস্থা", "কোড", "মেয়াদ"].map(x => <th key={x} className="px-5 py-3">{x}</th>)}</tr></thead><tbody>{rewards.map(r => <tr key={r.id} className="border-t border-slate-100"><td className="px-5 py-3"><b>{r.user?.name}</b><small className="block text-slate-500">{r.user?.phone}</small></td><td className="px-5 py-3">{r.side === "invitee" ? "নতুন বন্ধু" : "আমন্ত্রণকারী"}</td><td className="px-5 py-3 font-bold">{money(r.amount)}</td><td className="px-5 py-3">{r.coupon?.used_count ? "ব্যবহৃত" : status[r.status] || r.status}</td><td className="px-5 py-3 font-mono">{r.coupon?.code || "—"}</td><td className="px-5 py-3">{date(r.expires_at)}</td></tr>)}</tbody></table>{!rewards.length && <p className="p-6 text-center text-slate-500">এখনো কোনো রিওয়ার্ড ইস্যু হয়নি।</p>}</div></section>
  </div>;
}
