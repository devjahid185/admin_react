import { useState } from "react";
import { apiRequest } from "../../lib/api.js";

const labels = { pending: "বাকি", in_progress: "চলছে", done: "শেষ" };
const input = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#ee0012] disabled:bg-slate-50";
const money = (value) => `৳${Number(value || 0).toLocaleString("bn-BD")}`;

export default function EventTaskList({ token, tasks = [], canUpdate, onSaved }) {
  const [items, setItems] = useState(tasks);
  const [openId, setOpenId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const totalPlanned = items.reduce((sum, task) => sum + Number(task.planned_cost || 0), 0);
  const totalActual = items.reduce((sum, task) => sum + Number(task.actual_cost || 0), 0);
  const doneCount = items.filter((task) => task.status === "done").length;

  function change(id, field, value) {
    setItems((current) => current.map((task) => task.id === id ? { ...task, [field]: value } : task));
  }

  async function save(task) {
    setBusyId(task.id);
    setError("");
    try {
      const result = await apiRequest(`/admin/events/tasks/${task.id}`, {
        token, method: "PUT",
        body: {
          status: task.status, assignee: task.assignee || null, due_date: task.due_date || null,
          planned_cost: task.planned_cost === "" ? null : task.planned_cost,
          actual_cost: task.actual_cost === "" ? null : task.actual_cost,
          note: task.note || null,
        },
      });
      change(task.id, "updated_at", result.task.updated_at);
      setOpenId(null);
      onSaved?.();
    } catch (e) {
      setError(e.message || "কাজ সংরক্ষণ করা যায়নি");
    } finally {
      setBusyId(null);
    }
  }

  return <section className="mt-6 border-t border-slate-100 pt-5">
    <div className="flex items-start justify-between gap-3">
      <div><h3 className="text-base font-black">আয়োজনের কাজ</h3><p className="mt-1 text-xs text-slate-500">পরিকল্পনা থেকে আয়োজন পর্যন্ত প্রতিটি ধাপ</p></div>
      <span className="shrink-0 rounded-full bg-red-50 px-3 py-1.5 text-xs font-extrabold text-red-700">{doneCount}/{items.length} শেষ</span>
    </div>
    <div className="mt-4 grid grid-cols-2 gap-2">
      <div className="rounded-2xl bg-slate-50 p-3"><p className="text-xs text-slate-500">পরিকল্পিত খরচ</p><p className="mt-1 text-base font-black">{money(totalPlanned)}</p></div>
      <div className="rounded-2xl bg-red-50 p-3"><p className="text-xs text-red-600">বাস্তব খরচ</p><p className="mt-1 text-base font-black text-red-700">{money(totalActual)}</p></div>
    </div>
    {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="mt-4 space-y-2">{items.map((task, index) => <article key={task.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <button type="button" aria-expanded={openId === task.id} onClick={() => setOpenId(openId === task.id ? null : task.id)} className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-slate-50">
        <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-red-50 text-xs font-black text-red-700">{String(index + 1).padStart(2, "0")}</span>
        <span className="min-w-0 flex-1 text-sm font-bold">{task.title}</span>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${task.status === "done" ? "bg-emerald-50 text-emerald-700" : task.status === "in_progress" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{labels[task.status] || task.status}</span>
        <span aria-hidden="true" className="text-lg text-slate-400">{openId === task.id ? "⌃" : "⌄"}</span>
      </button>
      {openId === task.id && <div className="grid gap-3 border-t border-slate-100 bg-slate-50/70 p-3 sm:grid-cols-2">
        <label className="text-xs font-bold text-slate-700">অবস্থা<select disabled={!canUpdate} className={input} value={task.status} onChange={(event) => change(task.id, "status", event.target.value)}>{Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label className="text-xs font-bold text-slate-700">দায়িত্বে<input disabled={!canUpdate} className={input} value={task.assignee || ""} onChange={(event) => change(task.id, "assignee", event.target.value)} /></label>
        <label className="text-xs font-bold text-slate-700">শেষের তারিখ<input type="date" disabled={!canUpdate} className={input} value={task.due_date?.split("T")[0] || ""} onChange={(event) => change(task.id, "due_date", event.target.value)} /></label>
        <label className="text-xs font-bold text-slate-700">পরিকল্পিত খরচ<input type="number" min="0" disabled={!canUpdate} className={input} value={task.planned_cost ?? ""} onChange={(event) => change(task.id, "planned_cost", event.target.value)} /></label>
        <label className="text-xs font-bold text-slate-700">বাস্তব খরচ<input type="number" min="0" disabled={!canUpdate} className={input} value={task.actual_cost ?? ""} onChange={(event) => change(task.id, "actual_cost", event.target.value)} /></label>
        <label className="text-xs font-bold text-slate-700 sm:col-span-2">নোট<textarea disabled={!canUpdate} className={input} value={task.note || ""} onChange={(event) => change(task.id, "note", event.target.value)} /></label>
        {canUpdate && <button type="button" disabled={busyId === task.id} onClick={() => save(task)} className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 sm:col-span-2">{busyId === task.id ? "সংরক্ষণ হচ্ছে…" : "এই কাজ সংরক্ষণ করুন"}</button>}
      </div>}
    </article>)}</div>
  </section>;
}
