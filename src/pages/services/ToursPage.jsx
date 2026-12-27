import { useCallback, useEffect, useState } from "react";
import { apiRequest, apiUpload } from "../../lib/api.js";

const initialPartner = { name: "", phone: "", description: "", is_active: false };
const initialPackage = {
  tour_partner_id: "", title: "", destination: "", summary: "", itinerary: "",
  included: "", excluded: "", booking_terms: "", departure_point: "",
  duration_days: 1, duration_nights: 0, price_per_person: "", sort_order: 100, is_published: false,
};
const field = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100";
const label = "mb-1 block text-xs font-semibold text-slate-600";
const statusLabels = { new: "নতুন", contacted: "যোগাযোগ হয়েছে", confirmed: "নিশ্চিত", completed: "সম্পন্ন", cancelled: "বাতিল" };

function Input({ title, value, onChange, type = "text", required = false, min }) {
  return <label className="block"><span className={label}>{title}</span><input className={field} type={type} min={min} value={value ?? ""} required={required} onChange={e => onChange(e.target.value)} /></label>;
}

function TextArea({ title, value, onChange, rows = 3 }) {
  return <label className="block"><span className={label}>{title}</span><textarea className={field} rows={rows} value={value ?? ""} onChange={e => onChange(e.target.value)} /></label>;
}

export default function ToursPage({ token }) {
  const [data, setData] = useState({ partners: [], packages: [], bookings: [] });
  const [tab, setTab] = useState("packages");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [partner, setPartner] = useState(initialPartner);
  const [partnerId, setPartnerId] = useState(null);
  const [partnerImage, setPartnerImage] = useState(null);
  const [pkg, setPkg] = useState(initialPackage);
  const [packageId, setPackageId] = useState(null);
  const [packageImage, setPackageImage] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await apiRequest("/admin/tours", { token })); setError(""); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [token]);
  useEffect(() => { load(); }, [load]);
  const changePartner = (key, value) => setPartner(p => ({ ...p, [key]: value }));
  const changePackage = (key, value) => setPkg(p => ({ ...p, [key]: value }));

  async function savePartner(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const result = await apiRequest(partnerId ? `/admin/tours/partners/${partnerId}` : "/admin/tours/partners", {
        token, method: partnerId ? "PUT" : "POST", body: partner,
      });
      setPartnerId(result.partner.id);
      if (partnerImage) {
        const formData = new FormData(); formData.append("image", partnerImage);
        await apiUpload(`/admin/tours/images/partner/${result.partner.id}`, { token, formData });
      }
      setPartner(initialPartner); setPartnerId(null); setPartnerImage(null); await load();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  async function savePackage(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const body = {
        ...pkg, tour_partner_id: Number(pkg.tour_partner_id),
        duration_days: Number(pkg.duration_days), duration_nights: Number(pkg.duration_nights),
        price_per_person: Number(pkg.price_per_person), sort_order: Number(pkg.sort_order),
      };
      const result = await apiRequest(packageId ? `/admin/tours/packages/${packageId}` : "/admin/tours/packages", {
        token, method: packageId ? "PUT" : "POST", body,
      });
      setPackageId(result.package.id);
      if (packageImage) {
        const formData = new FormData(); formData.append("image", packageImage);
        await apiUpload(`/admin/tours/images/package/${result.package.id}`, { token, formData });
      }
      for (const image of galleryImages) {
        const formData = new FormData(); formData.append("image", image);
        await apiUpload(`/admin/tours/images/package_photo/${result.package.id}`, { token, formData });
      }
      setPkg(initialPackage); setPackageId(null); setPackageImage(null); setGalleryImages([]); await load();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  async function saveBooking(booking, status, adminNote) {
    setBusy(true); setError("");
    try {
      await apiRequest(`/admin/tours/bookings/${booking.id}`, { token, method: "PUT", body: { status, admin_note: adminNote } });
      await load();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  async function deletePhoto(id) {
    if (!window.confirm("এই ছবিটি সরাবেন?")) return;
    setBusy(true);
    try { await apiRequest(`/admin/tours/photos/${id}`, { token, method: "DELETE" }); await load(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  return <div className="space-y-6 p-4 md:p-7">
    <div className="rounded-2xl border border-red-100 bg-gradient-to-r from-red-50 to-white p-5">
      <p className="text-xs font-bold uppercase tracking-widest text-red-600">Tour operations</p>
      <h1 className="mt-1 text-2xl font-extrabold text-slate-900">ট্যুর ও ট্রাভেলস</h1>
      <p className="mt-1 text-sm text-slate-600">পার্টনার ও প্যাকেজ প্রকাশ করুন। অনুরোধ এলে ফোনে কথা বলে বুকিং নিশ্চিত করুন। কোনো অনলাইন পেমেন্ট নেই।</p>
      <div className="mt-4 flex flex-wrap gap-2">{[
        ["packages", `প্যাকেজ (${data.packages.length})`], ["bookings", `বুকিং অনুরোধ (${data.bookings.filter(b => b.status === "new").length} নতুন)`],
        ["partners", `পার্টনার (${data.partners.length})`],
      ].map(([key, text]) => <button key={key} type="button" onClick={() => setTab(key)} className={`rounded-full px-4 py-2 text-sm font-bold transition ${tab === key ? "bg-red-600 text-white shadow" : "bg-white text-slate-700 hover:bg-red-100"}`}>{text}</button>)}</div>
    </div>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {loading ? <p className="text-sm text-slate-500">লোড হচ্ছে…</p> : null}

    {tab === "partners" && <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
      <form onSubmit={savePartner} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold">{partnerId ? "পার্টনার সম্পাদনা" : "নতুন পার্টনার"}</h2>
        <Input title="কোম্পানির নাম" value={partner.name} required onChange={v => changePartner("name", v)} />
        <Input title="যোগাযোগের নম্বর (শুধু admin দেখবে)" value={partner.phone} onChange={v => changePartner("phone", v)} />
        <TextArea title="কোম্পানির পরিচিতি" value={partner.description} onChange={v => changePartner("description", v)} />
        <label className="block"><span className={label}>লোগো (ঐচ্ছিক)</span><input className={field} type="file" accept="image/*" onChange={e => setPartnerImage(e.target.files?.[0] || null)} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!partner.is_active} onChange={e => changePartner("is_active", e.target.checked)} /> অ্যাপে দেখানোর জন্য চালু</label>
        <div className="flex gap-2"><button disabled={busy} className="rounded-xl bg-red-600 px-5 py-2.5 font-bold text-white disabled:opacity-50">সংরক্ষণ</button>{partnerId && <button type="button" onClick={() => { setPartnerId(null); setPartner(initialPartner); setPartnerImage(null); }} className="rounded-xl border px-4">বাতিল</button>}</div>
      </form>
      <div className="space-y-3">{data.partners.map(p => <div key={p.id} className="flex items-center justify-between gap-3 rounded-2xl border bg-white p-4 shadow-sm"><div className="flex items-center gap-3">{p.logo_url && <img src={p.logo_url} alt="" className="h-14 w-14 rounded-xl object-cover" />}<div><b>{p.name}</b><p className="text-xs text-slate-500">{p.is_active ? "চালু" : "বন্ধ"} · {p.phone || "নম্বর নেই"}</p></div></div><button className="rounded-xl border px-3 py-2 text-sm" onClick={() => { setPartnerId(p.id); setPartner({ name: p.name, phone: p.phone || "", description: p.description || "", is_active: p.is_active }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>সম্পাদনা</button></div>)}{!data.partners.length && <p className="rounded-xl border bg-white p-5 text-sm">আগে পার্টনার যোগ করুন।</p>}</div>
    </div>}

    {tab === "packages" && <div className="grid gap-5 xl:grid-cols-[440px_1fr]">
      <form onSubmit={savePackage} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold">{packageId ? "প্যাকেজ সম্পাদনা" : "নতুন ট্যুর প্যাকেজ"}</h2>
        <label className="block"><span className={label}>পার্টনার</span><select required className={field} value={pkg.tour_partner_id} onChange={e => changePackage("tour_partner_id", e.target.value)}><option value="">বেছে নিন</option>{data.partners.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <div className="grid gap-3 sm:grid-cols-2"><Input title="প্যাকেজের নাম" value={pkg.title} required onChange={v => changePackage("title", v)} /><Input title="গন্তব্য" value={pkg.destination} required onChange={v => changePackage("destination", v)} /></div>
        <TextArea title="সংক্ষিপ্ত বিবরণ" value={pkg.summary} onChange={v => changePackage("summary", v)} />
        <div className="grid grid-cols-3 gap-3"><Input title="দিন" type="number" min="1" value={pkg.duration_days} required onChange={v => changePackage("duration_days", v)} /><Input title="রাত" type="number" min="0" value={pkg.duration_nights} required onChange={v => changePackage("duration_nights", v)} /><Input title="প্রতি জনের দাম ৳" type="number" min="1" value={pkg.price_per_person} required onChange={v => changePackage("price_per_person", v)} /></div>
        <Input title="যাত্রা শুরুর জায়গা" value={pkg.departure_point} onChange={v => changePackage("departure_point", v)} />
        <TextArea title="দিনভিত্তিক ভ্রমণসূচি" rows={5} value={pkg.itinerary} onChange={v => changePackage("itinerary", v)} />
        <div className="grid gap-3 sm:grid-cols-2"><TextArea title="দামের মধ্যে যা আছে" value={pkg.included} onChange={v => changePackage("included", v)} /><TextArea title="দামের বাইরে যা আছে" value={pkg.excluded} onChange={v => changePackage("excluded", v)} /></div>
        <TextArea title="বুকিং ও বাতিলের শর্ত" value={pkg.booking_terms} onChange={v => changePackage("booking_terms", v)} />
        <label className="block"><span className={label}>কভার ছবি</span><input className={field} type="file" accept="image/*" onChange={e => setPackageImage(e.target.files?.[0] || null)} /></label>
        <label className="block"><span className={label}>বিস্তারিত পাতার আরও ছবি (একাধিক)</span><input className={field} type="file" accept="image/*" multiple onChange={e => setGalleryImages(Array.from(e.target.files || []))} /></label>
        <div className="grid grid-cols-2 gap-3"><Input title="দেখানোর ক্রম" type="number" min="0" value={pkg.sort_order} onChange={v => changePackage("sort_order", v)} /><label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={!!pkg.is_published} onChange={e => changePackage("is_published", e.target.checked)} /> প্রকাশ করুন</label></div>
        <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">পার্টনার চালু এবং প্যাকেজ প্রকাশিত—দুটিই হলে অ্যাপে দেখা যাবে। ছবি ও সব তথ্য যাচাই করে প্রকাশ করুন।</p>
        <div className="flex gap-2"><button disabled={busy} className="rounded-xl bg-red-600 px-5 py-2.5 font-bold text-white disabled:opacity-50">সংরক্ষণ</button>{packageId && <button type="button" onClick={() => { setPackageId(null); setPkg(initialPackage); setPackageImage(null); }} className="rounded-xl border px-4">বাতিল</button>}</div>
      </form>
      <div className="space-y-3">{data.packages.map(p => <div key={p.id} className="overflow-hidden rounded-2xl border bg-white shadow-sm">{p.cover_url && <img src={p.cover_url} alt="" className="h-40 w-full object-cover" />}<div className="flex items-start justify-between gap-3 p-4"><div><span className={`rounded-full px-2 py-1 text-xs font-bold ${p.is_published ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{p.is_published ? "প্রকাশিত" : "খসড়া"}</span><h3 className="mt-2 font-bold text-slate-900">{p.title}</h3><p className="text-sm text-slate-600">{p.destination} · {p.duration_days} দিন {p.duration_nights} রাত · ৳{p.price_per_person}/জন</p><p className="text-xs text-slate-500">{p.partner?.name}</p></div><button className="rounded-xl border px-3 py-2 text-sm" onClick={() => { setPackageId(p.id); setPkg({ ...initialPackage, ...p, tour_partner_id: String(p.tour_partner_id) }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>সম্পাদনা</button></div>{p.photos?.length > 0 && <div className="flex flex-wrap gap-2 px-4 pb-4">{p.photos.map(photo => <div key={photo.id} className="relative"><img src={photo.image_url} alt="প্যাকেজের ছবি" className="h-16 w-20 rounded-lg object-cover" /><button type="button" disabled={busy} onClick={() => deletePhoto(photo.id)} className="absolute right-0 top-0 rounded-bl-lg bg-red-600 px-1 text-xs text-white" aria-label="ছবি সরান">×</button></div>)}</div>}</div>)}{!data.packages.length && <p className="rounded-xl border bg-white p-5 text-sm">এখনো প্যাকেজ নেই। আগে পার্টনার যোগ করে প্যাকেজ তৈরি করুন।</p>}</div>
    </div>}

    {tab === "bookings" && <div className="space-y-3">{data.bookings.map(b => <BookingCard key={`${b.id}-${b.updated_at}`} booking={b} disabled={busy} onSave={saveBooking} />)}{!data.bookings.length && <p className="rounded-xl border bg-white p-5 text-sm">এখনো কোনো বুকিং অনুরোধ নেই।</p>}</div>}
  </div>;
}

function BookingCard({ booking, disabled, onSave }) {
  const [status, setStatus] = useState(booking.status);
  const [note, setNote] = useState(booking.admin_note || "");
  return <div className="grid gap-4 rounded-2xl border bg-white p-5 shadow-sm lg:grid-cols-[1fr_280px]">
    <div><div className="flex flex-wrap items-center gap-2"><b className="text-slate-900">#{booking.id} · {booking.package_title_snapshot}</b><span className="rounded-full bg-red-50 px-2 py-1 text-xs font-bold text-red-700">{statusLabels[booking.status]}</span></div>
      <p className="mt-2 text-sm text-slate-700">{booking.customer_name} · <a className="font-bold text-red-600" href={`tel:${booking.customer_phone}`}>{booking.customer_phone}</a></p>
      <p className="text-sm text-slate-600">তারিখ: {String(booking.preferred_date).slice(0, 10)} · বড় {booking.adult_count} · শিশু {booking.child_count} · দেখানো দাম ৳{booking.price_per_person_snapshot}/জন</p>
      {booking.note && <p className="mt-2 rounded-xl bg-slate-50 p-3 text-sm">{booking.note}</p>}
    </div>
    <div className="space-y-2"><select className={field} value={status} onChange={e => setStatus(e.target.value)}>{Object.entries(statusLabels).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select><textarea className={field} rows="2" placeholder="Admin note" value={note} onChange={e => setNote(e.target.value)} /><button disabled={disabled} onClick={() => onSave(booking, status, note)} className="w-full rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">অবস্থা সংরক্ষণ</button></div>
  </div>;
}
