import { useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../../lib/api.js";
import EventTaskList from "./EventTaskList.jsx";

const statusLabels = {
  new: "নতুন", contacted: "যোগাযোগ হয়েছে", quoted: "প্রস্তাব পাঠানো",
  confirmed: "নিশ্চিত", completed: "সম্পন্ন", cancelled: "বাতিল",
};
const iconOptions = [
  "venue", "food", "catering", "decoration", "sound", "photography",
  "lighting", "media", "marriage", "invitation", "clothing", "jewellery",
  "cosmetics", "holud", "makeup", "flowers", "car", "honeymoon", "bridal_room",
];
const emptyCategory = { name: "", icon: "venue", sort_order: 100, is_active: true };
const button = "rounded-2xl px-4 py-2.5 text-sm font-extrabold transition active:scale-[.98] disabled:opacity-50";
const field = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#ee0012] disabled:bg-slate-50";
const money = (value) => `৳${Number(value || 0).toLocaleString("bn-BD")}`;
const formatBdDate = (value) => {
  if (!value) return "তারিখ নির্ধারিত নয়";
  const raw = String(value).slice(0, 10);
  const date = new Date(`${raw}T12:00:00+06:00`);
  return Number.isNaN(date.getTime()) ? raw : new Intl.DateTimeFormat("bn-BD", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka",
  }).format(date);
};
const statusStyle = (status) => status === "new"
  ? "bg-red-50 text-red-700"
  : status === "confirmed" || status === "completed"
    ? "bg-emerald-50 text-emerald-700"
    : status === "cancelled"
      ? "bg-slate-100 text-slate-500"
      : "bg-amber-50 text-amber-800";

export default function EventsPage({ token, permissions = {}, isSuper = false }) {
  const actions = permissions.events || [];
  const canCreate = isSuper || actions.includes("create");
  const canUpdate = isSuper || actions.includes("update");
  const [data, setData] = useState({ categories: [], bookings: [], counts: {} });
  const [tab, setTab] = useState("bookings");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setData(await apiRequest("/admin/events", { token }));
      setError("");
    } catch (e) {
      setError(e.message || "তথ্য লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!selected && !draft && !busy) load();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [load, selected, draft, busy]);

  const filtered = useMemo(
    () => data.bookings.filter((item) => filter === "all" || item.status === filter),
    [data.bookings, filter],
  );
  const nameById = useMemo(
    () => new Map(data.categories.map((item) => [Number(item.id), item.name])),
    [data.categories],
  );
  const activeCount = data.categories.filter((item) => item.is_active).length;

  async function saveBooking(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await apiRequest(`/admin/events/bookings/${selected.id}`, {
        token, method: "PUT",
        body: { status: selected.status, admin_note: selected.admin_note || "" },
      });
      setSelected(null);
      await load();
    } catch (e) {
      setError(e.message || "অনুরোধ সংরক্ষণ করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  async function saveCategory(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await apiRequest(draft.id ? `/admin/events/categories/${draft.id}` : "/admin/events/categories", {
        token, method: draft.id ? "PUT" : "POST",
        body: {
          name: draft.name.trim(), icon: draft.icon,
          sort_order: Number(draft.sort_order), is_active: !!draft.is_active,
        },
      });
      setDraft(null);
      await load();
    } catch (e) {
      setError(e.message || "সেবা সংরক্ষণ করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  return <div className="mx-auto max-w-6xl space-y-4 pb-10 text-slate-900">
    <section className="rounded-[26px] bg-[#e23d3d] p-5 text-white shadow-[0_14px_32px_rgba(180,30,40,.17)] sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[11px] font-black tracking-[.22em] text-white/75">EVENT OPERATIONS</p>
          <h1 className="mt-2 text-2xl font-black sm:text-3xl">ইভেন্ট ম্যানেজমেন্ট</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/85">অনুষ্ঠানের অনুরোধ, সেবা বিভাগ আর আয়োজনের কাজ এক জায়গায় নিয়ন্ত্রণ করুন।</p>
        </div>
        <a href="/admin/chat-events" className={`${button} inline-flex min-h-11 items-center justify-center bg-white text-[#c92231] shadow-sm hover:bg-red-50`}>
          গ্রাহকের লাইভ চ্যাট <span aria-hidden="true" className="ml-2">↗</span>
        </a>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2 sm:max-w-lg">
        {[
          [data.bookings.length, "মোট অনুরোধ"],
          [data.counts?.new || 0, "নতুন অনুরোধ"],
          [activeCount, "চালু সেবা"],
        ].map(([count, label]) => <div key={label} className="rounded-2xl bg-white/15 px-3 py-3">
          <p className="text-2xl font-black">{Number(count).toLocaleString("bn-BD")}</p>
          <p className="mt-0.5 text-[11px] leading-4 text-white/90">{label}</p>
        </div>)}
      </div>
    </section>

    <div className="sticky top-0 z-10 -mx-1 border-b border-red-100 bg-[#f8f9fb]/95 px-1 py-2 backdrop-blur">
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-1.5 shadow-sm">
        {[["bookings", "অনুরোধ"], ["categories", "সেবা বিভাগ"]].map(([key, label]) =>
          <button key={key} type="button" onClick={() => setTab(key)} className={`${button} ${tab === key ? "bg-red-600 text-white shadow-sm" : "text-slate-600"}`}>{label}</button>
        )}
      </div>
    </div>

    {error && <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      {error} <button type="button" onClick={load} className="ml-2 font-bold underline">আবার চেষ্টা</button>
    </div>}
    {loading && <p className="rounded-2xl bg-white p-5 text-sm text-slate-600">তথ্য আসছে…</p>}

    {!loading && tab === "bookings" && <>
      <div className="flex items-center justify-between gap-3">
        <div><h2 className="text-xl font-black">অনুষ্ঠানের অনুরোধ</h2><p className="mt-1 text-xs text-slate-500">গ্রাহকের তথ্য ও আয়োজনের কাজ দেখুন</p></div>
        <button type="button" onClick={load} className={`${button} border border-slate-200 bg-white text-slate-700`}>রিফ্রেশ</button>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[["all", "সব"], ...Object.entries(statusLabels)].map(([key, label]) =>
          <button key={key} type="button" onClick={() => setFilter(key)} className={`${button} shrink-0 px-3.5 py-2 ${filter === key ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700"}`}>{label}</button>
        )}
      </div>
      {filtered.length ? <div className="grid gap-3 lg:grid-cols-2">
        {filtered.map((item) => <BookingCard key={item.id} item={item} names={nameById} onOpen={() => { setSelected({ ...item }); setError(""); }} />)}
      </div> : <Empty text="এই বিভাগে এখন কোনো অনুরোধ নেই।" />}
    </>}

    {!loading && tab === "categories" && <>
      <div className="flex items-center justify-between gap-3">
        <div><h2 className="text-xl font-black">সেবা বিভাগ</h2><p className="mt-1 text-xs text-slate-500">চালু বিভাগগুলো অ্যাপে দেখা যাবে</p></div>
        {canCreate && <button type="button" onClick={() => { setDraft({ ...emptyCategory }); setError(""); }} className={`${button} bg-red-600 text-white`}>+ নতুন সেবা</button>}
      </div>
      {data.categories.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {data.categories.map((item) => <button key={item.id} type="button" disabled={!canUpdate} onClick={() => { setDraft({ ...item }); setError(""); }} className="flex min-h-20 items-center gap-3 rounded-[22px] border border-slate-100 bg-white p-4 text-left shadow-sm transition hover:border-red-200 hover:shadow-md disabled:cursor-default disabled:hover:border-slate-100 disabled:hover:shadow-sm">
          <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-red-50 text-xl font-black text-red-600">{item.name?.charAt(0) || "ই"}</span>
          <span className="min-w-0 flex-1"><strong className="block truncate text-sm sm:text-base">{item.name}</strong><span className="mt-1 block text-xs text-slate-500">ক্রম {Number(item.sort_order || 0).toLocaleString("bn-BD")}</span></span>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${item.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{item.is_active ? "চালু" : "বন্ধ"}</span>
        </button>)}
      </div> : <Empty text="এখনো কোনো সেবা বিভাগ যোগ হয়নি।" />}
    </>}

    {selected && <BookingDetail item={selected} names={nameById} busy={busy} canUpdate={canUpdate}
      token={token} error={error} onClose={() => { if (!busy) setSelected(null); }}
      onChange={(key, value) => setSelected((current) => ({ ...current, [key]: value }))}
      onSave={saveBooking} onTasksSaved={load} />}
    {draft && <CategoryEditor draft={draft} busy={busy} canUpdate={draft.id ? canUpdate : canCreate}
      error={error} onClose={() => { if (!busy) setDraft(null); }}
      onChange={(key, value) => setDraft((current) => ({ ...current, [key]: value }))} onSave={saveCategory} />}
  </div>;
}

function Empty({ text }) {
  return <div className="rounded-[22px] border border-dashed border-red-200 bg-white p-8 text-center text-sm text-slate-500">{text}</div>;
}

function BookingCard({ item, names, onOpen }) {
  const services = (item.category_ids || []).map((id) => names.get(Number(id))).filter(Boolean);
  return <article className="rounded-[22px] border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0"><p className="text-xs font-bold text-slate-500">অনুরোধ #{Number(item.id).toLocaleString("bn-BD")}</p><h3 className="mt-1 text-lg font-black">{item.event_type}</h3></div>
      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${statusStyle(item.status)}`}>{statusLabels[item.status] || item.status}</span>
    </div>
    <div className="mt-4 rounded-2xl bg-slate-50 p-3.5">
      <p className="font-bold">{item.customer_name}</p>
      <p className="mt-1 text-sm text-slate-600">{item.event_area} · {formatBdDate(item.event_date)}</p>
      <p className="mt-2 line-clamp-2 text-xs text-slate-600">{services.length ? services.join(" · ") : "সেবা নির্বাচন করা হয়নি"}</p>
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <a href={`tel:${item.customer_phone}`} className="flex min-h-11 items-center justify-center rounded-2xl border border-red-200 bg-red-50 px-2 text-center text-xs font-extrabold text-red-700 sm:text-sm">কল করুন</a>
      <button type="button" onClick={onOpen} className={`${button} bg-red-600 text-white`}>বিস্তারিত দেখুন</button>
    </div>
  </article>;
}

function Sheet({ title, subtitle, onClose, children, width = "max-w-xl" }) {
  return <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
    <div role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()} className={`flex max-h-[95dvh] w-full ${width} flex-col overflow-hidden rounded-t-[26px] bg-white shadow-2xl sm:max-h-[92vh] sm:rounded-[26px]`}>
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
        <div className="min-w-0"><h2 className="truncate text-xl font-black">{title}</h2>{subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}</div>
        <button type="button" onClick={onClose} aria-label="বন্ধ করুন" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-xl text-slate-600 hover:bg-red-50 hover:text-red-700">×</button>
      </div>
      <div className="min-h-0 overflow-y-auto p-5 sm:p-6">{children}</div>
    </div>
  </div>;
}

function BookingDetail({ item, names, busy, canUpdate, token, error, onClose, onChange, onSave, onTasksSaved }) {
  const services = (item.category_ids || []).map((id) => names.get(Number(id)) || `#${id}`).join(", ");
  return <Sheet title={item.event_type} subtitle={`অনুরোধ #${Number(item.id).toLocaleString("bn-BD")}`} onClose={onClose}>
    {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="grid gap-x-4 gap-y-3 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
      <Info label="গ্রাহক" value={item.customer_name} />
      <Info label="এলাকা" value={item.event_area} />
      <Info label="অনুষ্ঠানের তারিখ" value={formatBdDate(item.event_date)} />
      <Info label="অতিথি" value={item.guest_count || "জানানো হয়নি"} />
      <Info label="বাজেট" value={item.budget ? money(item.budget) : "জানানো হয়নি"} />
      <Info label="অবস্থা" value={statusLabels[item.status] || item.status} />
      <div className="sm:col-span-2"><Info label="সেবা" value={services || "সেবা নির্বাচন করা হয়নি"} /></div>
      {item.note && <div className="border-t border-slate-200 pt-3 sm:col-span-2"><Info label="গ্রাহকের কথা" value={item.note} /></div>}
    </div>
    <a href={`tel:${item.customer_phone}`} className="mt-3 flex min-h-11 items-center justify-center rounded-2xl border border-red-200 bg-red-50 text-sm font-extrabold text-red-700">{item.customer_phone} · কল করুন</a>
    <form onSubmit={onSave} className="mt-5 space-y-3 border-t border-slate-100 pt-5">
      <h3 className="text-base font-black">অনুরোধের অগ্রগতি</h3>
      <label className="block text-sm font-semibold text-slate-700">অবস্থা<select className={field} value={item.status} disabled={!canUpdate} onChange={(event) => onChange("status", event.target.value)}>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label className="block text-sm font-semibold text-slate-700">অ্যাডমিন নোট<textarea className={`${field} min-h-24`} value={item.admin_note || ""} disabled={!canUpdate} onChange={(event) => onChange("admin_note", event.target.value)} /></label>
      {canUpdate && <button disabled={busy} className={`${button} w-full bg-red-600 text-white`}>{busy ? "সংরক্ষণ হচ্ছে…" : "আপডেট সংরক্ষণ করুন"}</button>}
    </form>
    <EventTaskList key={item.id} token={token} tasks={item.tasks || []} canUpdate={canUpdate} onSaved={onTasksSaved} />
  </Sheet>;
}

function Info({ label, value }) {
  return <div><span className="block text-xs font-semibold text-slate-500">{label}</span><span className="mt-0.5 block font-semibold text-slate-900">{value}</span></div>;
}

function CategoryEditor({ draft, busy, canUpdate, error, onClose, onChange, onSave }) {
  return <Sheet title={draft.id ? "সেবা সম্পাদনা" : "নতুন সেবা"} subtitle="অ্যাপে যে বিভাগগুলো দেখাবে তা নিয়ন্ত্রণ করুন" onClose={onClose} width="max-w-md">
    {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <form onSubmit={onSave} className="space-y-4">
      <label className="block text-sm font-semibold text-slate-700">সেবার নাম<input required maxLength={100} className={field} value={draft.name} onChange={(event) => onChange("name", event.target.value)} /></label>
      <label className="block text-sm font-semibold text-slate-700">আইকন<select className={field} value={draft.icon} onChange={(event) => onChange("icon", event.target.value)}>{iconOptions.map((icon) => <option key={icon} value={icon}>{icon}</option>)}</select></label>
      <label className="block text-sm font-semibold text-slate-700">ক্রম<input type="number" min="0" max="9999" required className={field} value={draft.sort_order} onChange={(event) => onChange("sort_order", event.target.value)} /></label>
      <label className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-sm font-bold"><input type="checkbox" className="h-4 w-4 accent-red-600" checked={!!draft.is_active} onChange={(event) => onChange("is_active", event.target.checked)} />অ্যাপে সেবাটি চালু রাখুন</label>
      {canUpdate && <button disabled={busy} className={`${button} w-full bg-red-600 text-white`}>{busy ? "সংরক্ষণ হচ্ছে…" : "সেবা সংরক্ষণ করুন"}</button>}
    </form>
  </Sheet>;
}
