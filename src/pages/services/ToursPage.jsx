import { useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest, apiUpload } from "../../lib/api.js";
import { formatBdDate } from "../../lib/formatters.js";
import TourEditorSheet from "./TourEditorSheet.jsx";

const emptyPartner = { name: "", phone: "", description: "", is_active: true };
const emptyPackage = {
  tour_partner_id: "", title: "", destination: "", summary: "", itinerary: "",
  included: "", excluded: "", booking_terms: "", departure_point: "",
  departure_weekday: null, departure_month_day: null, departure_time: "",
  duration_days: 1, duration_nights: 0, price_per_person: "", sort_order: 100, is_published: false,
};
const states = { new: "নতুন", contacted: "যোগাযোগ হয়েছে", confirmed: "নিশ্চিত", completed: "সম্পন্ন", cancelled: "বাতিল" };
const money = (value) => `৳${Number(value || 0).toLocaleString("bn-BD")}`;
const date = formatBdDate;
const button = "rounded-2xl px-4 py-2.5 text-sm font-extrabold transition active:scale-[.98] disabled:opacity-50";

export default function ToursPage({ token, permissions = {}, isSuper = false }) {
  const actions = permissions.tours || [];
  const canCreate = isSuper || actions.includes("create");
  const canUpdate = isSuper || actions.includes("update");
  const canDelete = isSuper || actions.includes("delete");
  const [data, setData] = useState({ partners: [], packages: [], bookings: [] });
  const [tab, setTab] = useState("bookings");
  const [filter, setFilter] = useState("all");
  const [editor, setEditor] = useState(null);
  const [partner, setPartner] = useState(emptyPartner);
  const [pkg, setPkg] = useState(emptyPackage);
  const [partnerImage, setPartnerImage] = useState(null);
  const [packageImage, setPackageImage] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      setData(await apiRequest("/admin/tours", { token }));
      setError("");
    } catch (err) { setError(err.message || "তথ্য পাওয়া যায়নি।"); }
    finally { setLoading(false); }
  }, [token]);
  useEffect(() => { load(true); }, [load]);
  useEffect(() => {
    const timer = window.setInterval(() => { if (!editor && !busy) load(); }, 30000);
    return () => window.clearInterval(timer);
  }, [load, editor, busy]);

  const newCount = Number(data.booking_counts?.new ?? data.bookings.filter((item) => item.status === "new").length);
  const bookings = useMemo(() => data.bookings.filter((item) => filter === "all" || item.status === filter), [data.bookings, filter]);
  const openPartner = (item = null) => {
    setPartner(item ? { name: item.name, phone: item.phone || "", description: item.description || "", is_active: !!item.is_active } : emptyPartner);
    setPartnerImage(null); setError("");
    setEditor({ kind: "partner", id: item?.id || null });
  };
  const openPackage = (item = null) => {
    setPkg(item ? { ...emptyPackage, ...item, tour_partner_id: String(item.tour_partner_id) } : emptyPackage);
    setPackageImage(null); setGalleryImages([]); setError("");
    setEditor({ kind: "package", id: item?.id || null });
  };
  const closeEditor = () => { if (!busy) { setEditor(null); setError(""); } };
  const changePackage = (key, value) => setPkg((current) => ({
    ...current, [key]: value,
    ...(key === "departure_weekday" && value !== null ? { departure_month_day: null } : {}),
    ...(key === "departure_month_day" && value !== null ? { departure_weekday: null } : {}),
  }));
  const upload = async (path, image) => {
    const formData = new FormData();
    formData.append("image", image);
    await apiUpload(path, { token, formData });
  };
  const savePartner = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const result = await apiRequest(editor.id ? `/admin/tours/partners/${editor.id}` : "/admin/tours/partners", {
        token, method: editor.id ? "PUT" : "POST", body: partner,
      });
      if (partnerImage) await upload(`/admin/tours/images/partner/${result.partner.id}`, partnerImage);
      setEditor(null); await load();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  const savePackage = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const body = {
        ...pkg, tour_partner_id: Number(pkg.tour_partner_id),
        duration_days: Number(pkg.duration_days), duration_nights: Number(pkg.duration_nights),
        price_per_person: Number(pkg.price_per_person), sort_order: Number(pkg.sort_order),
        departure_weekday: pkg.departure_weekday === "" || pkg.departure_weekday == null ? null : Number(pkg.departure_weekday),
        departure_month_day: pkg.departure_month_day === "" || pkg.departure_month_day == null ? null : Number(pkg.departure_month_day),
      };
      const result = await apiRequest(editor.id ? `/admin/tours/packages/${editor.id}` : "/admin/tours/packages", {
        token, method: editor.id ? "PUT" : "POST", body,
      });
      if (packageImage) await upload(`/admin/tours/images/package/${result.package.id}`, packageImage);
      for (const image of galleryImages) await upload(`/admin/tours/images/package_photo/${result.package.id}`, image);
      setEditor(null); await load();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  const saveBooking = async (item, status, adminNote) => {
    setBusy(true); setError("");
    try {
      await apiRequest(`/admin/tours/bookings/${item.id}`, { token, method: "PUT", body: { status, admin_note: adminNote } });
      await load();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  const removePhoto = async (id) => {
    if (!window.confirm("এই ছবিটি সরাবেন?")) return;
    setBusy(true); setError("");
    try { await apiRequest(`/admin/tours/photos/${id}`, { token, method: "DELETE" }); await load(); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return <div className="mx-auto max-w-6xl space-y-4 pb-8">
    <section className="rounded-[26px] bg-[#e23d3d] p-5 text-white shadow-[0_14px_32px_rgba(180,30,40,.17)] sm:p-7">
      <p className="text-[11px] font-black tracking-[.22em] text-white/75">TOUR OPERATIONS</p>
      <h1 className="mt-2 text-2xl font-black sm:text-3xl">ট্যুর ও ট্রাভেলস</h1>
      <p className="mt-2 text-sm leading-6 text-white/85">বুকিং অনুরোধ, প্যাকেজ আর পার্টনার—সব এক জায়গায় নিয়ন্ত্রণ করুন।</p>
      <div className="mt-5 grid grid-cols-3 gap-2 sm:max-w-lg">
        {[[newCount, "নতুন অনুরোধ"], [data.packages.filter((item) => item.is_published).length, "চালু প্যাকেজ"], [data.partners.filter((item) => item.is_active).length, "সক্রিয় পার্টনার"]].map(([count, label]) =>
          <div key={label} className="rounded-2xl bg-white/15 px-3 py-3"><p className="text-2xl font-black">{Number(count).toLocaleString("bn-BD")}</p><p className="mt-0.5 text-[11px] leading-4 text-white/90">{label}</p></div>
        )}
      </div>
    </section>
    <div className="sticky top-0 z-10 -mx-1 border-b border-red-100 bg-[#f8f9fb]/95 px-1 py-2 backdrop-blur">
      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-white p-1.5 shadow-sm">
        {[[ "bookings", `বুকিং ${newCount ? `· ${newCount}` : ""}` ], ["packages", "প্যাকেজ"], ["partners", "পার্টনার"]].map(([key, title]) =>
          <button key={key} type="button" onClick={() => setTab(key)} className={`${button} px-2 ${tab === key ? "bg-red-600 text-white shadow-sm" : "text-slate-600"}`}>{title}</button>
        )}
      </div>
    </div>
    {error && !editor && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error} <button type="button" onClick={() => load(true)} className="font-bold underline">আবার চেষ্টা</button></p>}
    {loading && <p className="rounded-2xl bg-white p-5 text-sm text-slate-600">তথ্য আসছে…</p>}

    {tab === "bookings" && !loading && <>
      <div className="flex items-center justify-between gap-3"><div><h2 className="text-xl font-black text-slate-900">বুকিং অনুরোধ</h2><p className="text-xs text-slate-500">গ্রাহককে ফোন করে তথ্য যাচাই করুন</p></div><button type="button" onClick={() => load(true)} className={`${button} border border-slate-200 bg-white text-slate-700`}>রিফ্রেশ</button></div>
      <div className="flex gap-2 overflow-x-auto pb-1">{[["all","সব"],["new","নতুন"],["contacted","যোগাযোগ"],["confirmed","নিশ্চিত"],["completed","সম্পন্ন"],["cancelled","বাতিল"]].map(([key,name]) => <button key={key} type="button" onClick={() => setFilter(key)} className={`${button} shrink-0 px-3.5 py-2 ${filter === key ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700"}`}>{name}</button>)}</div>
      <div className="grid gap-3 lg:grid-cols-2">{bookings.map((item) => <BookingCard key={`${item.id}-${item.updated_at}`} item={item} busy={busy} canUpdate={canUpdate} onSave={saveBooking} />)}</div>
      {!bookings.length && <Empty text="এই বিভাগে এখন কোনো বুকিং নেই।" />}
    </>}

    {tab === "packages" && !loading && <>
      <div className="flex items-center justify-between gap-3"><div><h2 className="text-xl font-black text-slate-900">ট্যুর প্যাকেজ</h2><p className="text-xs text-slate-500">প্রকাশিত ও খসড়া প্যাকেজ</p></div>{canCreate && <button type="button" onClick={() => openPackage()} className={`${button} bg-red-600 text-white`}>+ নতুন প্যাকেজ</button>}</div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{data.packages.map((item) => <article key={item.id} className="overflow-hidden rounded-[22px] border border-slate-100 bg-white shadow-sm">
        {item.cover_url ? <img src={item.cover_url} alt="" className="h-40 w-full object-cover" /> : <div className="grid h-32 place-items-center bg-red-50 text-sm font-bold text-red-500">কভার ছবি যোগ করুন</div>}
        <div className="space-y-2 p-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-extrabold ${item.is_published ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{item.is_published ? "প্রকাশিত" : "খসড়া"}</span><h3 className="text-lg font-black text-slate-900">{item.title}</h3><p className="text-sm text-slate-600">{item.destination} · {item.duration_days} দিন {item.duration_nights} রাত</p><p className="text-xs text-slate-500">{item.partner?.name || "পার্টনার নেই"}</p><div className="flex items-center justify-between gap-2 pt-2"><strong className="text-lg text-red-600">{money(item.price_per_person)}<span className="text-xs font-medium text-slate-500"> / জন</span></strong>{canUpdate && <button type="button" onClick={() => openPackage(item)} className={`${button} border border-red-100 bg-red-50 text-red-700`}>সম্পাদনা</button>}</div>
          {!!item.photos?.length && <div className="flex gap-2 overflow-x-auto border-t border-slate-100 pt-3">{item.photos.map((photo) => <div key={photo.id} className="relative shrink-0"><img src={photo.image_url} alt="প্যাকেজের ছবি" className="h-16 w-20 rounded-xl object-cover" />{canDelete && <button type="button" onClick={() => removePhoto(photo.id)} disabled={busy} aria-label="ছবি সরান" className="absolute right-0 top-0 rounded-bl-lg bg-red-600 px-1.5 text-white">×</button>}</div>)}</div>}
        </div>
      </article>)}</div>
      {!data.packages.length && <Empty text="এখনো কোনো প্যাকেজ নেই। আগে পার্টনার যোগ করুন।" />}
    </>}

    {tab === "partners" && !loading && <>
      <div className="flex items-center justify-between gap-3"><div><h2 className="text-xl font-black text-slate-900">ট্যুর পার্টনার</h2><p className="text-xs text-slate-500">সক্রিয় পার্টনারের প্যাকেজ অ্যাপে দেখা যাবে</p></div>{canCreate && <button type="button" onClick={() => openPartner()} className={`${button} bg-red-600 text-white`}>+ নতুন পার্টনার</button>}</div>
      <div className="grid gap-3 sm:grid-cols-2">{data.partners.map((item) => <article key={item.id} className="flex items-center gap-3 rounded-[22px] border border-slate-100 bg-white p-4 shadow-sm">{item.logo_url ? <img src={item.logo_url} alt="" className="h-16 w-16 shrink-0 rounded-2xl object-cover" /> : <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-red-50 text-2xl font-black text-red-600">{item.name?.charAt(0)}</div>}<div className="min-w-0 flex-1"><h3 className="truncate font-black text-slate-900">{item.name}</h3><p className="text-xs text-slate-500">{item.phone || "নম্বর দেওয়া হয়নি"}</p><span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${item.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{item.is_active ? "চালু" : "বন্ধ"}</span></div>{canUpdate && <button type="button" onClick={() => openPartner(item)} className={`${button} border border-red-100 bg-red-50 px-3 text-red-700`}>এডিট</button>}</article>)}</div>
      {!data.partners.length && <Empty text="এখনো পার্টনার যোগ করা হয়নি।" />}
    </>}

    {editor && <TourEditorSheet kind={editor.kind} editing={!!editor.id} partner={partner} pkg={pkg} partners={data.partners} busy={busy} error={error} canUpload={canCreate} onClose={closeEditor} onSave={editor.kind === "partner" ? savePartner : savePackage} onPartnerChange={(key,value) => setPartner((current) => ({ ...current, [key]: value }))} onPackageChange={changePackage} onPartnerImage={setPartnerImage} onPackageImage={setPackageImage} onGalleryImages={setGalleryImages} />}
  </div>;
}

function Empty({ text }) {
  return <div className="rounded-[22px] border border-dashed border-red-200 bg-white p-8 text-center text-sm text-slate-500">{text}</div>;
}

function BookingCard({ item, busy, canUpdate, onSave }) {
  const [status, setStatus] = useState(item.status);
  const [note, setNote] = useState(item.admin_note || "");
  const changed = status !== item.status || note !== (item.admin_note || "");
  return <article className="rounded-[22px] border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-bold text-slate-500">বুকিং #{item.id} · {date(item.created_at)}</p><h3 className="mt-1 text-lg font-black text-slate-900">{item.package_title_snapshot}</h3></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${item.status === "new" ? "bg-red-50 text-red-700" : item.status === "confirmed" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{states[item.status] || item.status}</span></div>
    <div className="mt-4 rounded-2xl bg-slate-50 p-3.5"><p className="font-bold text-slate-900">{item.customer_name}</p><p className="mt-1 text-sm text-slate-600">যাত্রা {date(item.preferred_date)} · বড় {item.adult_count} · শিশু {item.child_count}</p><p className="mt-1 text-sm font-bold text-red-600">{money(item.price_per_person_snapshot)} / জন</p>{item.note && <p className="mt-2 border-t border-slate-200 pt-2 text-sm text-slate-700">গ্রাহকের কথা: {item.note}</p>}</div>
    <a href={`tel:${item.customer_phone}`} className="mt-3 flex min-h-11 items-center justify-center rounded-2xl border border-red-200 bg-red-50 text-sm font-extrabold text-red-700">☎ {item.customer_phone} · কল করুন</a>
    {canUpdate && <div className="mt-3 space-y-2"><div className="grid grid-cols-[1fr_auto] gap-2"><select aria-label="বুকিংয়ের অবস্থা" value={status} onChange={(event) => setStatus(event.target.value)} className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold">{Object.entries(states).map(([key,value]) => <option key={key} value={key}>{value}</option>)}</select><button type="button" disabled={busy || !changed} onClick={() => onSave(item,status,note)} className={`${button} bg-red-600 text-white`}>সংরক্ষণ</button></div><textarea aria-label="অ্যাডমিনের নোট" placeholder="অ্যাডমিনের নোট (ঐচ্ছিক)" value={note} onChange={(event) => setNote(event.target.value)} rows={2} className="w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></div>}
  </article>;
}
