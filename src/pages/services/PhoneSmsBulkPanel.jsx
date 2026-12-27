import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../../lib/api.js";
import { formatDateTime } from "../../lib/formatters.js";

export default function PhoneSmsBulkPanel({ token, gateway, batches, onQueued, onCancel }) {
  const [selected, setSelected] = useState([]);
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const requestNo = useRef(0);

  useEffect(() => {
    const current = ++requestNo.current;
    setPreview(null);
    apiRequest("/admin/phone-sms/audiences", { method: "POST", token, body: { groups: selected } })
      .then((data) => { if (current === requestNo.current) setPreview(data); })
      .catch((e) => { if (current === requestNo.current) setError(e.message || "নম্বর গণনা করা যায়নি।"); });
  }, [selected, token]);

  function toggle(key) {
    setError("");
    setSelected((old) => old.includes(key) ? old.filter((item) => item !== key) : [...old, key]);
  }

  async function queue() {
    if (!preview || !selected.length || !preview.unique_count || !message.trim()) return;
    if (!window.confirm(`${preview.unique_count}টি আলাদা নম্বরে এই একই SMS পাঠানোর তালিকায় দেবেন? SIM অপারেটরের প্রতি SMS ও বাংলা বার্তার একাধিক অংশের চার্জ লাগতে পারে।`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await apiRequest("/admin/phone-sms/batches", {
        method: "POST", token,
        body: { groups: selected, message: message.trim(), signature: preview.signature, idempotency_key: crypto.randomUUID() },
      });
      setNotice(`${data.recipient_count}টি নম্বর queue-তে যোগ হয়েছে। নিচে progress দেখুন।`);
      setMessage("");
      await onQueued();
    } catch (e) {
      setError(e.message || "SMS তালিকা যোগ করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-4 rounded-2xl border border-red-100 bg-red-50/40 p-4">
    <div>
      <h3 className="text-base font-bold text-slate-900">Category ধরে একসাথে SMS</h3>
      <p className="text-sm text-slate-600">এক বা একাধিক category বাছুন। একই গ্রাহক অনেক জায়গায় থাকলেও নম্বর একবারই যাবে।</p>
    </div>
    {error && <div className="rounded-xl bg-red-100 p-3 text-sm text-red-800">{error}</div>}
    {notice && <div className="rounded-xl bg-green-100 p-3 text-sm text-green-800">{notice}</div>}
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={() => setSelected(preview?.groups?.map((g) => g.key) || [])} className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700">সব category বাছুন</button>
      <button type="button" onClick={() => setSelected([])} className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700">নির্বাচন সরান</button>
    </div>
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {(preview?.groups || []).map((group) => <label key={group.key} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${selected.includes(group.key) ? "border-red-400 bg-white" : "border-slate-200 bg-white/70"}`}>
        <input type="checkbox" checked={selected.includes(group.key)} onChange={() => toggle(group.key)} className="mt-1 h-4 w-4 accent-red-700" />
        <span className="min-w-0"><b className="block text-sm text-slate-800">{group.label}</b><small className="text-slate-500">{group.total_accounts}টি রেকর্ড · {group.eligible_numbers}টি আলাদা নম্বর</small></span>
      </label>)}
    </div>
    <div className="rounded-xl border border-red-100 bg-white p-4">
      <b className="text-xl text-red-700">{preview?.unique_count ?? 0}টি আলাদা নম্বর</b>
      <p className="mt-1 text-xs text-slate-600">{preview?.excluded_note || "নম্বর গণনা হচ্ছে..."}</p>
    </div>
    <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={320} rows={4} placeholder="সব নির্বাচিত গ্রাহকের জন্য একই SMS লিখুন" className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm" />
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-xs text-slate-500">{message.length}/320 অক্ষর · বাংলা SMS কয়েকটি অংশে ভাগ হতে পারে</span>
      <button type="button" disabled={busy || !gateway?.enabled || !selected.length || !preview?.unique_count || !message.trim()} onClick={queue} className="rounded-xl bg-red-700 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">SMS queue করুন</button>
    </div>
    <div className="space-y-2">
      <h4 className="font-semibold text-slate-800">সাম্প্রতিক batch</h4>
      {!batches.length && <p className="text-sm text-slate-500">এখনও কোনো batch নেই।</p>}
      {batches.map((batch) => <div key={batch.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm">
        <div><b>Batch #{batch.id}</b> <span className="text-slate-500">· {formatDateTime(batch.created_at)}</span><p className="text-xs text-slate-500">{batch.recipient_count}টি নম্বর · {batch.groups?.map((key) => preview?.groups?.find((g) => g.key === key)?.label || key).join(", ")}</p></div>
        <div className="flex flex-wrap gap-2 text-xs"><span className="rounded bg-amber-50 px-2 py-1 text-amber-800">অপেক্ষায় {batch.counts?.queued || 0}</span><span className="rounded bg-green-50 px-2 py-1 text-green-700">পাঠানো {batch.counts?.sent || 0}</span><span className="rounded bg-red-50 px-2 py-1 text-red-700">ব্যর্থ {batch.counts?.failed || 0}</span><span className="rounded bg-slate-100 px-2 py-1">বাতিল {batch.counts?.cancelled || 0}</span></div>
        {!!batch.counts?.queued && <button type="button" onClick={() => { if (window.confirm(`Batch #${batch.id}-এর অপেক্ষমাণ ${batch.counts.queued}টি SMS বাতিল করবেন?`)) onCancel(batch.id); }} className="text-xs font-semibold text-red-700 hover:underline">অপেক্ষমাণগুলো বাতিল</button>}
      </div>)}
    </div>
  </div>;
}
