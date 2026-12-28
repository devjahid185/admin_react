import { useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../../lib/api.js";
import { formatBdDate } from "../../lib/formatters.js";

const dateLabel = formatBdDate;
const money = (value) => `৳${Number(value || 0).toLocaleString("bn-BD")}`;

export default function TourStaffDashboard({ token, onOpen }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await apiRequest("/admin/tours", { token }));
      setError("");
    } catch (err) { setError(err.message || "ট্যুরের তথ্য পাওয়া যায়নি।"); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const timer = window.setInterval(load, 30000);
    return () => window.clearInterval(timer);
  }, [load]);
  useEffect(() => {
    window.addEventListener("bholavashi:admin-live-update", load);
    return () => window.removeEventListener("bholavashi:admin-live-update", load);
  }, [load]);

  const summary = useMemo(() => {
    const packages = data?.packages || [];
    const bookings = data?.bookings || [];
    return {
      packages: packages.filter((item) => item.is_published).length,
      newBookings: Number(data?.booking_counts?.new ?? bookings.filter((item) => item.status === "new").length),
      contacted: Number(data?.booking_counts?.contacted ?? bookings.filter((item) => item.status === "contacted").length),
      confirmed: Number(data?.booking_counts?.confirmed ?? bookings.filter((item) => item.status === "confirmed").length),
    };
  }, [data]);

  return <div className="mx-auto max-w-5xl space-y-5 pb-8">
    <section className="overflow-hidden rounded-[26px] bg-[#e23d3d] p-6 text-white shadow-[0_16px_40px_rgba(180,35,45,.2)] sm:p-8">
      <p className="text-xs font-bold tracking-[.2em] text-white/80">TOUR OPERATIONS</p>
      <h2 className="mt-3 text-2xl font-black sm:text-3xl">আপনার ট্যুর ড্যাশবোর্ড</h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-white/90">প্যাকেজ, যাত্রার তথ্য আর নতুন বুকিং এক জায়গা থেকে দেখুন। গ্রাহককে ফোন করে বুকিং নিশ্চিত করুন।</p>
      <button type="button" onClick={() => onOpen("tours")} className="mt-5 rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-[#af1723] shadow-sm transition active:scale-[.98]">ট্যুর পরিচালনা করুন →</button>
    </section>

    {error && <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}<button type="button" onClick={load} className="ml-3 font-bold underline">আবার চেষ্টা</button></div>}
    {loading && !data ? <p className="rounded-2xl bg-white p-5 text-sm text-slate-600">তথ্য আসছে…</p> : null}

    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[["নতুন অনুরোধ", summary.newBookings, "text-[#d72832]", "bg-red-50"], ["যোগাযোগ হয়েছে", summary.contacted, "text-amber-700", "bg-amber-50"], ["নিশ্চিত বুকিং", summary.confirmed, "text-emerald-700", "bg-emerald-50"], ["চালু প্যাকেজ", summary.packages, "text-[#d72832]", "bg-red-50"]].map(([label, value, color, bg]) =>
        <div key={label} className="rounded-[22px] border border-slate-100 bg-white p-4 shadow-sm"><span className={`inline-flex rounded-xl ${bg} px-2.5 py-1 text-[11px] font-bold ${color}`}>{label}</span><p className="mt-3 text-3xl font-black text-slate-900">{Number(value).toLocaleString("bn-BD")}</p></div>
      )}
    </div>

    <section className="rounded-[24px] border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-3"><div><h3 className="text-lg font-extrabold">সাম্প্রতিক বুকিং</h3><p className="text-xs text-slate-500">নতুন অনুরোধগুলো আগে দেখানো হচ্ছে</p></div><button type="button" onClick={() => onOpen("tours")} className="shrink-0 text-sm font-bold text-red-600">সব দেখুন →</button></div>
      <div className="mt-4 space-y-3">{(data?.bookings || []).slice().sort((a, b) => Number(b.status === "new") - Number(a.status === "new") || b.id - a.id).slice(0, 5).map((item) =>
        <div key={item.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 sm:flex sm:items-center sm:justify-between sm:gap-3"><div className="min-w-0"><p className="truncate font-bold text-slate-900">{item.customer_name} · {item.package_title_snapshot}</p><p className="mt-1 text-xs text-slate-600">{dateLabel(item.preferred_date)} · {money(item.price_per_person_snapshot)}/জন</p></div><div className="mt-3 flex items-center gap-2 sm:mt-0"><span className={`rounded-full px-2 py-1 text-xs font-bold ${item.status === "new" ? "bg-red-100 text-red-700" : "bg-white text-slate-600"}`}>{item.status === "new" ? "নতুন" : item.status === "confirmed" ? "নিশ্চিত" : "দেখা হয়েছে"}</span><a href={`tel:${item.customer_phone}`} className="rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white">কল করুন</a></div></div>
      )}{!data?.bookings?.length && !loading && <p className="py-5 text-center text-sm text-slate-500">এখনো কোনো বুকিং অনুরোধ নেই।</p>}</div>
    </section>

    <button type="button" onClick={() => onOpen("profile")} className="w-full rounded-2xl border border-red-100 bg-white p-4 text-left text-sm font-bold text-slate-800 shadow-sm">আমার প্রোফাইল ও পাসওয়ার্ড <span className="float-right text-red-600">→</span></button>
  </div>;
}
