import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api.js";
import { formatDateTime } from "../../lib/formatters.js";
import PhoneSmsBulkPanel from "./PhoneSmsBulkPanel.jsx";

const stateText = { queued: "অপেক্ষায়", claimed: "ফোনে পাঠানো হচ্ছে", sent: "পাঠানো হয়েছে", failed: "ব্যর্থ", cancelled: "বাতিল", uncertain: "অনিশ্চিত" };

export default function PhoneSmsGatewayPanel({ token }) {
  const [gateway, setGateway] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [batches, setBatches] = useState([]);
  const [pairCode, setPairCode] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refresh() {
    const data = await apiRequest("/admin/phone-sms", { token });
    setGateway(data.gateway);
    setJobs(data.jobs || []);
    setBatches(data.batches || []);
  }

  useEffect(() => {
    refresh().catch((e) => setError(e.message));
    const timer = setInterval(() => refresh().catch(() => {}), 10000);
    return () => clearInterval(timer);
  }, [token]);

  async function act(path, method = "POST", body = undefined) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await apiRequest(path, { token, method, body });
      if (data.token) setPairCode(data.token);
      if (data.message) setNotice(data.message);
      await refresh();
      return true;
    } catch (e) {
      setError(e.message || "কাজটি করা যায়নি।");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function send(e) {
    e.preventDefault();
    if (await act("/admin/phone-sms/jobs", "POST", { phone: phone.trim(), message: message.trim() })) {
      setPhone("");
      setMessage("");
    }
  }

  return <section className="space-y-4 rounded-2xl border border-red-100 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold text-slate-900">ফোনের SIM দিয়ে SMS</h2>
        <p className="text-sm text-slate-600">এখানে নম্বর ও বার্তা দিলে পেয়ার করা Android ফোন নিজে থেকে পাঠাবে। ফোনে ইন্টারনেট, SIM ও SMS permission চালু থাকতে হবে।</p>
      </div>
      <span className={`rounded-full px-3 py-1 text-sm font-semibold ${gateway?.paired && gateway?.enabled ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-800"}`}>
        {gateway?.paired ? gateway?.enabled ? "চালু" : "বন্ধ" : "ফোন পেয়ার করা হয়নি"}
      </span>
    </div>
    {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {notice && <div className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{notice}</div>}
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={busy} onClick={() => { if (!gateway?.paired || window.confirm("নতুন কোড করলে পুরোনো ফোনের সংযোগ বন্ধ হবে। চালাবেন?")) act("/admin/phone-sms/pair"); }} className="rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{gateway?.paired ? "নতুন পেয়ারিং কোড" : "ফোন পেয়ার করুন"}</button>
      {gateway?.paired && <button type="button" disabled={busy} onClick={() => act("/admin/phone-sms/enabled", "PUT", { enabled: !gateway.enabled })} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 disabled:opacity-50">{gateway.enabled ? "SMS বন্ধ করুন" : "SMS চালু করুন"}</button>}
      <span className="text-xs text-slate-500">শেষ সংযোগ: {gateway?.last_seen_at ? formatDateTime(gateway.last_seen_at) : "এখনও নেই"}</span>
    </div>
    {pairCode && <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
      <b>এই কোডটি এখনই ফোনের SMS Gateway APK-তে দিন। পেজ ছাড়লে আর দেখা যাবে না।</b>
      <div className="mt-2 select-all break-all rounded-lg bg-white p-3 font-mono text-base text-slate-900">{pairCode}</div>
    </div>}
    <PhoneSmsBulkPanel token={token} gateway={gateway} batches={batches} onQueued={refresh} onCancel={(id) => act(`/admin/phone-sms/batches/${id}/cancel`)} />
    <div className="text-sm font-semibold text-slate-800">একটি নম্বরে SMS</div>
    <form onSubmit={send} className="grid gap-3 rounded-xl bg-slate-50 p-4 md:grid-cols-[220px_1fr_auto]">
      <input required pattern="(?:\+?88)?01[3-9][0-9]{8}" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
      <textarea required maxLength={320} rows={2} placeholder="বাংলায় SMS লিখুন" value={message} onChange={(e) => setMessage(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
      <button disabled={busy || !gateway?.enabled} className="self-start rounded-xl bg-red-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">SMS পাঠানোর তালিকায় দিন</button>
    </form>
    <p className="text-xs text-slate-500">প্রতি বার একটি নম্বর। SIM অপারেটরের SMS চার্জ প্রযোজ্য। ফোনে পাঠানো নিশ্চিত না হওয়া পর্যন্ত status দেখুন; মাঝপথে ফোন বন্ধ হলে “ফোনে পাঠানো হচ্ছে” অবস্থায় থাকতে পারে।</p>
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-600"><tr><th className="p-3">নম্বর</th><th className="p-3">বার্তা</th><th className="p-3">অবস্থা</th><th className="p-3">সময়</th><th className="p-3">কাজ</th></tr></thead>
        <tbody>{jobs.map((job) => <tr key={job.id} className="border-t border-slate-100 align-top"><td className="p-3 whitespace-nowrap">{job.phone}</td><td className="max-w-sm whitespace-pre-wrap break-words p-3">{job.message}</td><td className="p-3">{stateText[job.status] || job.status}{job.error_message && <small className="block text-red-700">{job.error_message}</small>}</td><td className="p-3 whitespace-nowrap">{formatDateTime(job.created_at)}</td><td className="p-3">{job.status === "queued" && <button type="button" disabled={busy} onClick={() => act(`/admin/phone-sms/jobs/${job.id}/cancel`)} className="text-red-700 hover:underline">বাতিল</button>}{job.status === "claimed" && <button type="button" disabled={busy} onClick={() => { if (window.confirm("ফোনের sent messages দেখে নিয়েছেন? অনিশ্চিত হিসেবে বন্ধ করলে এই SMS আর স্বয়ংক্রিয়ভাবে পাঠানো হবে না।")) act(`/admin/phone-sms/jobs/${job.id}/uncertain`); }} className="text-amber-700 hover:underline">অনিশ্চিত হিসেবে বন্ধ</button>}</td></tr>)}</tbody>
      </table>
      {!jobs.length && <p className="p-5 text-center text-sm text-slate-500">এখনও কোনো SMS নেই।</p>}
    </div>
  </section>;
}
