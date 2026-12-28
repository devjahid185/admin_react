import { useEffect, useState } from "react";
import { apiRequest, apiUpload } from "../../lib/api.js";
import { formatDateTime } from "../../lib/formatters.js";

const statusLabels = {
  submitted: "নতুন অনুরোধ", quoted: "দাম জানানো হয়েছে", confirmed: "নিশ্চিত",
  sample_collected: "নমুনা নেওয়া হয়েছে", testing: "পরীক্ষা চলছে",
  report_ready: "রিপোর্ট প্রস্তুত", completed: "সম্পন্ন", cancelled: "বাতিল",
};
const emptyCenter = { name: "", area: "", address: "", phone: "", opening_hours: "", supports_home_collection: false, home_collection_fee: 0, is_active: false, sort_order: 100 };
const emptyTest = { diagnostic_center_id: "", name: "", price: "", preparation_note: "", is_active: true };
const fieldClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#ee0012]";
const primaryClass = "rounded-xl bg-[#ee0012] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#c90010] disabled:opacity-50";
const secondaryClass = "rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700";
const money = n => `৳${Number(n || 0).toLocaleString("bn-BD")}`;

export default function DiagnosticsPage({ token }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("requests");
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState(null);
  const [center, setCenter] = useState(emptyCenter);
  const [centerEdit, setCenterEdit] = useState(null);
  const [test, setTest] = useState(emptyTest);
  const [testEdit, setTestEdit] = useState(null);
  const [quote, setQuote] = useState({ diagnostic_center_id: "", quoted_amount: "", collection_fee: "", test_names: "", admin_note: "" });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = async (nextPage = page, nextFilter = filter) => {
    try {
      const result = await apiRequest(`/admin/diagnostics?page=${nextPage}${nextFilter ? `&status=${encodeURIComponent(nextFilter)}` : ""}`, { token });
      setData(result); setPage(nextPage); setError("");
    } catch (e) { setError(e.message || "তথ্য আনা যাচ্ছে না"); }
  };
  useEffect(() => { load(1); }, [token]);

  const openRequest = async id => {
    try {
      const result = await apiRequest(`/admin/diagnostics/requests/${id}`, { token });
      setSelected(result);
      setQuote({ diagnostic_center_id: result.diagnostic_center_id || "", quoted_amount: result.quoted_amount ?? "", collection_fee: result.collection_fee ?? "", test_names: result.test_names || "", admin_note: result.admin_note || "" });
      setFile(null);
    } catch (e) { setError(e.message); }
  };
  const refreshSelected = async () => { await load(); if (selected) await openRequest(selected.id); };
  const perform = async fn => {
    setBusy(true); setError("");
    try { await fn(); await refreshSelected(); }
    catch (e) { setError(e.message || "কাজটি করা যায়নি"); }
    finally { setBusy(false); }
  };
  const saveCenter = e => { e.preventDefault(); perform(async () => {
    await apiRequest(centerEdit ? `/admin/diagnostics/centers/${centerEdit}` : "/admin/diagnostics/centers", { method: centerEdit ? "PUT" : "POST", token, body: { ...center, home_collection_fee: Number(center.home_collection_fee || 0), sort_order: Number(center.sort_order || 100) } });
    setCenter(emptyCenter); setCenterEdit(null);
  }); };
  const saveTest = e => { e.preventDefault(); perform(async () => {
    await apiRequest(testEdit ? `/admin/diagnostics/tests/${testEdit}` : "/admin/diagnostics/tests", { method: testEdit ? "PUT" : "POST", token, body: { ...test, diagnostic_center_id: Number(test.diagnostic_center_id), price: Number(test.price || 0) } });
    setTest(emptyTest); setTestEdit(null);
  }); };
  const openFile = async kind => {
    try { const result = await apiRequest(`/admin/diagnostics/requests/${selected.id}/files/${kind}`, { token }); window.open(result.url, "_blank", "noopener,noreferrer"); }
    catch (e) { setError(e.message); }
  };
  const centerField = (label, key, type = "text") => <label key={key} className="block text-sm font-semibold text-slate-700">{label}<input className={`mt-1.5 ${fieldClass}`} type={type} value={center[key] ?? ""} onChange={e => setCenter(x => ({ ...x, [key]: e.target.value }))} required={key === "name"} /></label>;
  const testField = (label, key, type = "text") => <label key={key} className="block text-sm font-semibold text-slate-700">{label}<input className={`mt-1.5 ${fieldClass}`} type={type} min={type === "number" ? 0 : undefined} value={test[key] ?? ""} onChange={e => setTest(x => ({ ...x, [key]: e.target.value }))} required={["name", "price"].includes(key)} /></label>;

  return <div className="space-y-5 pb-10">
    <div className="rounded-3xl border border-[#f2d3d5] border-l-4 border-l-[#ee0012] bg-white p-6 text-[#101827] shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-[#ee0012]">Bholavashi / Healthcare</p>
      <h1 className="mt-2 text-2xl font-black md:text-3xl">ডায়াগনস্টিক সেবা</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">একাধিক সেন্টার, সেন্টারভিত্তিক পরীক্ষা ও দাম, প্রেসক্রিপশন, বাসা থেকে নমুনা এবং ব্যক্তিগত রিপোর্ট এক জায়গায় দেখুন।</p>
    </div>
    {error && <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[["নতুন অনুরোধ", data?.stats?.new], ["নিশ্চিতের অপেক্ষায়", data?.stats?.waiting_confirmation], ["পরীক্ষা চলছে", data?.stats?.in_progress], ["রিপোর্ট প্রস্তুত", data?.stats?.report_ready]].map(([label, count]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-sm text-slate-500">{label}</div><div className="mt-2 text-2xl font-black text-[#ee0012]">{count ?? 0}</div></div>)}
    </div>
    <div className="flex flex-wrap gap-2">{[["requests", "অনুরোধ"], ["centers", "সেন্টার"], ["tests", "পরীক্ষা ও দাম"]].map(([key, label]) => <button key={key} onClick={() => setTab(key)} className={`rounded-full px-5 py-2 text-sm font-bold ${tab === key ? "bg-[#ee0012] text-white" : "bg-white text-slate-700"}`}>{label}</button>)}</div>

    {tab === "requests" && <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(340px,440px)]">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"><h2 className="font-black">রোগীর অনুরোধ</h2><select className={fieldClass} style={{ width: 190 }} value={filter} onChange={e => { setFilter(e.target.value); load(1, e.target.value); }}><option value="">সব অবস্থা</option>{Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></div>
        {(data?.requests?.data || []).map(r => <button key={r.id} onClick={() => openRequest(r.id)} className={`w-full border-b p-4 text-left transition hover:bg-red-50 ${selected?.id === r.id ? "bg-red-50" : ""}`}><div className="flex items-center justify-between gap-3"><b>#{r.id} · {r.patient_name}</b><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700">{statusLabels[r.status] || r.status}</span></div><p className="mt-1 text-sm text-slate-500">{r.area} · {r.contact_phone} · {r.center?.name || "সেন্টার বাছা হয়নি"}</p></button>)}
        {!data?.requests?.data?.length && <p className="p-6 text-sm text-slate-500">এখনো অনুরোধ নেই।</p>}
        <div className="flex items-center justify-end gap-2 p-4"><button className={secondaryClass} disabled={page <= 1} onClick={() => load(page - 1)}>আগের</button><span className="text-sm">{page}</span><button className={secondaryClass} disabled={!data?.requests?.next_page_url} onClick={() => load(page + 1)}>পরের</button></div>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">{!selected ? <p className="text-sm text-slate-500">বিস্তারিত দেখতে বাম দিক থেকে একটি অনুরোধ বাছুন।</p> : <div className="space-y-4">
        <div><div className="flex items-start justify-between gap-2"><h2 className="text-xl font-black">#{selected.id} · {selected.patient_name}</h2><button onClick={() => setSelected(null)} aria-label="বন্ধ করুন" className="text-xl text-slate-500">×</button></div><p className="mt-1 text-sm text-slate-500">{statusLabels[selected.status]} · {selected.contact_phone}</p></div>
        <div className="rounded-xl bg-slate-50 p-4 text-sm leading-7">এলাকা: {selected.area}<br />ঠিকানা: {selected.address || "—"}<br />সেবা: {selected.service_mode === "home" ? "বাসা থেকে নমুনা" : "সেন্টারে পরীক্ষা"}<br />সুবিধার সময়: {{ morning: "সকাল", afternoon: "বিকেল", any: "যেকোনো সময়" }[selected.preferred_period] || "—"}<br />রোগীর লেখা পরীক্ষা: {selected.test_names || "—"}<br />নোট: {selected.note || "—"}<br />বাছা পরীক্ষা: {selected.items?.map(i => i.test_name).join(", ") || "—"}</div>
        {selected.has_prescription && <button className={secondaryClass} onClick={() => openFile("prescription")}>প্রেসক্রিপশন দেখুন</button>}
        {selected.has_report && <button className={secondaryClass} onClick={() => openFile("report")}>রিপোর্ট দেখুন</button>}
        {selected.total_amount !== null && <p className="rounded-xl bg-red-50 p-3 font-black text-red-900">পরীক্ষা {money(selected.quoted_amount)} + নমুনা {money(selected.collection_fee)} = {money(selected.total_amount)}</p>}
        {["submitted", "quoted"].includes(selected.status) && <form onSubmit={e => { e.preventDefault(); perform(() => apiRequest(`/admin/diagnostics/requests/${selected.id}/quote`, { method: "PUT", token, body: { ...quote, diagnostic_center_id: Number(quote.diagnostic_center_id), quoted_amount: Number(quote.quoted_amount), collection_fee: Number(quote.collection_fee || 0) } })); }} className="space-y-3 border-t pt-4">
          <h3 className="font-black">সেন্টার ও দাম জানানো</h3><select className={fieldClass} value={quote.diagnostic_center_id} required onChange={e => { const chosen = data?.centers?.find(c => c.id === Number(e.target.value)); setQuote(x => ({ ...x, diagnostic_center_id: e.target.value, collection_fee: selected.service_mode === "home" ? (chosen?.home_collection_fee ?? "") : 0 })); }}><option value="">সেন্টার বাছুন</option>{data?.centers?.filter(c => c.is_active).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <div className="grid grid-cols-2 gap-2"><label className="text-sm">পরীক্ষার দাম<input className={fieldClass} type="number" min="0" value={quote.quoted_amount} required onChange={e => setQuote(x => ({ ...x, quoted_amount: e.target.value }))} /></label><label className="text-sm">নমুনা সংগ্রহ খরচ<input className={fieldClass} type="number" min="0" value={quote.collection_fee} onChange={e => setQuote(x => ({ ...x, collection_fee: e.target.value }))} /></label></div>
          <textarea className={fieldClass} rows="2" placeholder="পরীক্ষার নাম বা সংশোধন" value={quote.test_names} onChange={e => setQuote(x => ({ ...x, test_names: e.target.value }))} /><textarea className={fieldClass} rows="2" placeholder="রোগীর জন্য প্রস্তুতি, সময় বা বার্তা" value={quote.admin_note} onChange={e => setQuote(x => ({ ...x, admin_note: e.target.value }))} />
          <button disabled={busy} className={primaryClass}>দাম পাঠান</button>
        </form>}
        <div className="flex flex-wrap gap-2 border-t pt-4">
          {(selected.status === "quoted" ? [["confirmed", "ফোনে নিশ্চিত"]] : selected.status === "confirmed" ? [["sample_collected", "নমুনা নেওয়া হয়েছে"], ["testing", "পরীক্ষা শুরু"]] : selected.status === "sample_collected" ? [["testing", "পরীক্ষা শুরু"]] : selected.status === "report_ready" ? [["completed", "সম্পন্ন করুন"]] : []).map(([value, label]) => <button key={value} disabled={busy} className={secondaryClass} onClick={() => perform(() => apiRequest(`/admin/diagnostics/requests/${selected.id}/status`, { method: "PUT", token, body: { status: value } }))}>{label}</button>)}
          {["submitted", "quoted", "confirmed", "sample_collected", "testing", "report_ready"].includes(selected.status) && <button disabled={busy} className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-700" onClick={() => { if (window.confirm("অনুরোধ বাতিল করবেন?")) perform(() => apiRequest(`/admin/diagnostics/requests/${selected.id}/status`, { method: "PUT", token, body: { status: "cancelled" } })); }}>বাতিল</button>}
        </div>
        {["testing", "report_ready"].includes(selected.status) && <div className="space-y-2 border-t pt-4"><h3 className="font-black">ব্যক্তিগত রিপোর্ট আপলোড</h3><input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={e => setFile(e.target.files?.[0] || null)} /><button className={primaryClass} disabled={!file || busy} onClick={() => perform(() => { const fd = new FormData(); fd.append("report", file); return apiUpload(`/admin/diagnostics/requests/${selected.id}/report`, { token, formData: fd }); })}>রিপোর্ট দিন</button><p className="text-xs text-slate-500">শুধু এই অনুরোধের রোগী ও অনুমতিপ্রাপ্ত অ্যাডমিন রিপোর্ট দেখতে পারবেন।</p></div>}
        {selected.events?.length > 0 && <div className="border-t pt-4"><h3 className="font-black">অবস্থার ইতিহাস</h3>{selected.events.map(e => <p className="mt-2 text-xs text-slate-500" key={e.id}>{statusLabels[e.status] || e.status} · {formatDateTime(e.created_at)} {e.note ? `· ${e.note}` : ""}</p>)}</div>}
      </div>}</section>
    </div>}

    {tab === "centers" && <div className="grid gap-5 xl:grid-cols-[minmax(330px,440px)_1fr]"><form onSubmit={saveCenter} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-black">{centerEdit ? "সেন্টার সম্পাদনা" : "নতুন সেন্টার"}</h2>{[["সেন্টারের নাম", "name"], ["এলাকা", "area"], ["ঠিকানা", "address"], ["ফোন", "phone"], ["খোলার সময়", "opening_hours"]].map(([label, key]) => centerField(label, key))}<div className="grid grid-cols-2 gap-3">{centerField("নমুনা সংগ্রহ খরচ", "home_collection_fee", "number")}{centerField("ক্রম", "sort_order", "number")}</div><label className="flex gap-2 text-sm"><input type="checkbox" checked={Boolean(center.supports_home_collection)} onChange={e => setCenter(x => ({ ...x, supports_home_collection: e.target.checked }))} /> বাসা থেকে নমুনা নেয়</label><label className="flex gap-2 text-sm"><input type="checkbox" checked={Boolean(center.is_active)} onChange={e => setCenter(x => ({ ...x, is_active: e.target.checked }))} /> অ্যাপে চালু</label><div className="flex gap-2"><button disabled={busy} className={primaryClass}>সেভ করুন</button>{centerEdit && <button type="button" className={secondaryClass} onClick={() => { setCenter(emptyCenter); setCenterEdit(null); }}>বাতিল</button>}</div></form>
      <div className="space-y-3">{data?.centers?.map(c => <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={c.id}><div className="flex justify-between gap-3"><div><b className="text-lg">{c.name}</b><p className="mt-1 text-sm text-slate-500">{c.area} · {c.address}</p><p className="mt-1 text-sm text-slate-500">{c.phone} · {c.opening_hours}</p><p className="mt-1 text-xs font-bold text-[#ee0012]">{c.tests?.length || 0}টি পরীক্ষা · {c.supports_home_collection ? "বাসা থেকে নমুনা" : "শুধু সেন্টারে"} · {c.is_active ? "চালু" : "বন্ধ"}</p></div><button className={secondaryClass} onClick={() => { setCenter({ ...c }); setCenterEdit(c.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>সম্পাদনা</button></div></div>)}{!data?.centers?.length && <p className="rounded-xl bg-white p-5 text-slate-500">প্রথম সেন্টার যোগ করুন। সেন্টার যাচাই করে তারপর চালু করুন।</p>}</div></div>}

    {tab === "tests" && <div className="grid gap-5 xl:grid-cols-[minmax(330px,440px)_1fr]"><form onSubmit={saveTest} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-black">{testEdit ? "পরীক্ষা সম্পাদনা" : "নতুন পরীক্ষা"}</h2><label className="block text-sm font-semibold">সেন্টার<select className={`mt-1.5 ${fieldClass}`} value={test.diagnostic_center_id} onChange={e => setTest(x => ({ ...x, diagnostic_center_id: e.target.value }))} required><option value="">সেন্টার বাছুন</option>{data?.centers?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>{testField("পরীক্ষার নাম", "name")}{testField("দাম (৳)", "price", "number")}{testField("প্রস্তুতির কথা", "preparation_note")}<label className="flex gap-2 text-sm"><input type="checkbox" checked={Boolean(test.is_active)} onChange={e => setTest(x => ({ ...x, is_active: e.target.checked }))} /> অ্যাপে চালু</label><div className="flex gap-2"><button disabled={busy} className={primaryClass}>সেভ করুন</button>{testEdit && <button type="button" className={secondaryClass} onClick={() => { setTest(emptyTest); setTestEdit(null); }}>বাতিল</button>}</div></form>
      <div className="space-y-4">{data?.centers?.map(c => <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={c.id}><h3 className="mb-3 font-black">{c.name}</h3>{c.tests?.map(t => <div key={t.id} className="flex items-center justify-between border-t py-3 text-sm"><div><b>{t.name}</b><p className="text-slate-500">{money(t.price)} · {t.is_active ? "চালু" : "বন্ধ"}{t.preparation_note ? ` · ${t.preparation_note}` : ""}</p></div><button className="font-bold text-[#ee0012]" onClick={() => { setTest({ ...t }); setTestEdit(t.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>সম্পাদনা</button></div>)}{!c.tests?.length && <p className="text-sm text-slate-500">কোনো পরীক্ষা যোগ হয়নি।</p>}</section>)}</div></div>}
  </div>;
}
