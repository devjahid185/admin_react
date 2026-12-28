import { useEffect } from "react";

const field = "mt-1 w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100";

function Input({ label, value, onChange, type = "text", required, min, max }) {
  return <label className="block text-xs font-bold text-slate-700">{label}<input className={field} type={type} value={value ?? ""} onChange={e => onChange(e.target.value)} required={required} min={min} max={max} /></label>;
}
function TextArea({ label, value, onChange, rows = 3 }) {
  return <label className="block text-xs font-bold text-slate-700">{label}<textarea className={field} rows={rows} value={value ?? ""} onChange={e => onChange(e.target.value)} /></label>;
}

export default function TourEditorSheet({ kind, editing, partner, pkg, partners, busy, error, canUpload, onClose, onSave, onPartnerChange, onPackageChange, onPartnerImage, onPackageImage, onGalleryImages }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === "Escape" && !busy) onClose(); };
    window.addEventListener("keydown", onKey);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = old; };
  }, [busy, onClose]);

  return <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/55 sm:items-center sm:p-4" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
    <div role="dialog" aria-modal="true" aria-label={kind === "partner" ? "পার্টনার সম্পাদনা" : "প্যাকেজ সম্পাদনা"} className="flex h-[100dvh] w-full max-w-2xl flex-col overflow-hidden bg-[#f7f8fa] shadow-2xl sm:h-auto sm:max-h-[92dvh] sm:rounded-[26px]">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-red-100 bg-white px-4 py-4 sm:px-6">
        <div><p className="text-[11px] font-extrabold uppercase tracking-widest text-red-600">TOUR CONTROL</p><h2 className="mt-1 text-xl font-black text-slate-900">{editing ? "তথ্য সম্পাদনা" : "নতুন যোগ করুন"} · {kind === "partner" ? "পার্টনার" : "প্যাকেজ"}</h2></div>
        <button type="button" onClick={onClose} disabled={busy} aria-label="বন্ধ করুন" className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-red-50 text-2xl text-red-700">×</button>
      </div>
      <form id="tour-editor-form" onSubmit={onSave} className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {kind === "partner" ? <>
          <Input label="কোম্পানির নাম" value={partner.name} required onChange={v => onPartnerChange("name", v)} />
          <Input label="যোগাযোগের নম্বর (শুধু admin)" value={partner.phone} onChange={v => onPartnerChange("phone", v)} />
          <TextArea label="কোম্পানির পরিচিতি" value={partner.description} onChange={v => onPartnerChange("description", v)} />
          {canUpload && <label className="block text-xs font-bold text-slate-700">লোগো (ঐচ্ছিক)<input className={field} type="file" accept="image/*" onChange={e => onPartnerImage(e.target.files?.[0] || null)} /></label>}
          <label className="flex items-center gap-3 rounded-2xl bg-white p-4 text-sm font-bold text-slate-700"><input type="checkbox" className="h-5 w-5 accent-red-600" checked={!!partner.is_active} onChange={e => onPartnerChange("is_active", e.target.checked)} /> অ্যাপে দেখানোর জন্য চালু</label>
        </> : <>
          <label className="block text-xs font-bold text-slate-700">ট্যুর পার্টনার<select className={field} required value={pkg.tour_partner_id} onChange={e => onPackageChange("tour_partner_id", e.target.value)}><option value="">পার্টনার বেছে নিন</option>{partners.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <div className="grid gap-3 sm:grid-cols-2"><Input label="প্যাকেজের নাম" value={pkg.title} required onChange={v => onPackageChange("title", v)} /><Input label="গন্তব্য" value={pkg.destination} required onChange={v => onPackageChange("destination", v)} /></div>
          <TextArea label="সংক্ষিপ্ত পরিচিতি" value={pkg.summary} onChange={v => onPackageChange("summary", v)} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3"><Input label="দিন" type="number" min="1" value={pkg.duration_days} required onChange={v => onPackageChange("duration_days", v)} /><Input label="রাত" type="number" min="0" value={pkg.duration_nights} required onChange={v => onPackageChange("duration_nights", v)} /><div className="col-span-2 sm:col-span-1"><Input label="প্রতি জনের দাম ৳" type="number" min="1" value={pkg.price_per_person} required onChange={v => onPackageChange("price_per_person", v)} /></div></div>
          <Input label="যাত্রাস্থান" value={pkg.departure_point} onChange={v => onPackageChange("departure_point", v)} />
          <div className="grid gap-3 sm:grid-cols-2"><label className="block text-xs font-bold text-slate-700">সাপ্তাহিক যাত্রার দিন<select className={field} value={pkg.departure_weekday ?? ""} onChange={e => onPackageChange("departure_weekday", e.target.value || null)}><option value="">নির্দিষ্ট নয়</option>{[[0,"রবিবার"],[1,"সোমবার"],[2,"মঙ্গলবার"],[3,"বুধবার"],[4,"বৃহস্পতিবার"],[5,"শুক্রবার"],[6,"শনিবার"]].map(([day,name]) => <option key={day} value={day}>{name}</option>)}</select></label><Input label="অথবা মাসের তারিখ" type="number" min="1" max="31" value={pkg.departure_month_day ?? ""} onChange={v => onPackageChange("departure_month_day", v || null)} /></div>
          <Input label="যাত্রার সময়" value={pkg.departure_time} onChange={v => onPackageChange("departure_time", v)} />
          <TextArea label="যাত্রা ও ভ্রমণসূচি" rows={4} value={pkg.itinerary} onChange={v => onPackageChange("itinerary", v)} />
          <TextArea label="প্যাকেজে যা থাকছে" rows={5} value={pkg.included} onChange={v => onPackageChange("included", v)} />
          <TextArea label="দামের বাইরে যা আছে" value={pkg.excluded} onChange={v => onPackageChange("excluded", v)} />
          <TextArea label="বুকিং ও বাতিলের শর্ত" rows={4} value={pkg.booking_terms} onChange={v => onPackageChange("booking_terms", v)} />
          {canUpload && <label className="block text-xs font-bold text-slate-700">কভার ছবি<input className={field} type="file" accept="image/*" onChange={e => onPackageImage(e.target.files?.[0] || null)} /></label>}
          {canUpload && <label className="block text-xs font-bold text-slate-700">আরও ছবি<input className={field} type="file" accept="image/*" multiple onChange={e => onGalleryImages(Array.from(e.target.files || []))} /></label>}
          <div className="grid grid-cols-2 gap-3"><Input label="দেখানোর ক্রম" type="number" min="0" value={pkg.sort_order} onChange={v => onPackageChange("sort_order", v)} /><label className="flex items-end gap-3 rounded-2xl bg-white p-3 text-xs font-bold text-slate-700"><input type="checkbox" className="h-5 w-5 accent-red-600" checked={!!pkg.is_published} onChange={e => onPackageChange("is_published", e.target.checked)} /> অ্যাপে প্রকাশ করুন</label></div>
          <p className="rounded-2xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">সাপ্তাহিক দিন অথবা মাসের নির্দিষ্ট তারিখ—একটি নিয়ম দিন। প্রকাশের আগে দাম, ছবি ও শর্ত যাচাই করুন।</p>
        </>}
      </form>
      <div className="flex shrink-0 gap-3 border-t border-slate-200 bg-white px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-6"><button type="button" onClick={onClose} disabled={busy} className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700">বাতিল</button><button type="submit" form="tour-editor-form" disabled={busy} className="flex-1 rounded-2xl bg-red-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-red-100 disabled:opacity-50">{busy ? "সংরক্ষণ হচ্ছে…" : "তথ্য সংরক্ষণ করুন"}</button></div>
    </div>
  </div>;
}
