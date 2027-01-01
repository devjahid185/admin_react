import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../../lib/api.js";
import { formatDateTime } from "../../lib/formatters.js";

export default function ServiceChatListPage({ token, service, title, onOpen, listState, onListStateChange }) {
  const { search, page } = listState;
  const [rows, setRows] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      try {
        const pages = await Promise.all(Array.from({ length: page }, (_, index) =>
          apiRequest(`/admin/service-chats?per_page=100&page=${index + 1}&service=${encodeURIComponent(service)}`, { token })));
        if (!alive) return;
        setRows(pages.flatMap((result) => result.data || []));
        setHasMore(pages.at(-1).current_page < pages.at(-1).last_page);
        setError("");
      } catch (err) {
        if (alive) setError(err.message || "চ্যাটের তালিকা লোড করা যায়নি।");
      } finally {
        if (alive) setLoading(false);
      }
    };
    setLoading(true);
    refresh();
    const interval = window.setInterval(refresh, 5000);
    return () => { alive = false; window.clearInterval(interval); };
  }, [token, service, page]);

  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return rows;
    return rows.filter((row) => [row.customer?.name, row.customer?.phone, row.service_label, row.last_message_preview]
      .some((value) => String(value || "").toLocaleLowerCase().includes(query)));
  }, [rows, search]);

  const unread = rows.reduce((total, row) => total + Number(row.admin_unread_count || 0), 0);

  return <div className="mx-auto max-w-5xl space-y-5 text-[#17212b]">
    <header className="rounded-[22px] border border-[#f3d7db] bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#ee0012]">Customer conversations</p>
          <h2 className="mt-1 text-2xl font-black">{title}</h2>
          <p className="mt-1 text-sm text-[#667085]">এই সেবার কাস্টমারদের বার্তা দেখুন ও উত্তর দিন।</p>
        </div>
        <div className="flex gap-2 text-xs font-bold">
          <span className="rounded-full bg-[#f6f7f9] px-3 py-2">{rows.length}টি চ্যাট</span>
          {unread > 0 && <span className="rounded-full bg-[#fff0f1] px-3 py-2 text-[#d80011]">{unread}টি অপঠিত</span>}
        </div>
      </div>
      <label className="mt-5 block">
        <span className="sr-only">চ্যাট খুঁজুন</span>
        <input value={search} onChange={(event) => onListStateChange((current) => ({ ...current, search: event.target.value }))} placeholder="নাম, নম্বর বা মেসেজ দিয়ে খুঁজুন" className="w-full rounded-2xl border border-[#e6e8ed] bg-[#fafafa] px-4 py-3 text-sm outline-none transition focus:border-[#ee0012] focus:bg-white" />
      </label>
    </header>

    {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    {loading && rows.length === 0 && <p className="rounded-2xl bg-white p-6 text-sm text-[#667085]">চ্যাট লোড হচ্ছে…</p>}
    {!loading && visible.length === 0 && <div className="rounded-[22px] border border-[#ececec] bg-white p-10 text-center text-[#667085]">{search ? "এই নামে কোনো চ্যাট পাওয়া যায়নি।" : "এখনো চ্যাট আসেনি।"}</div>}

    <div className="grid gap-3 md:grid-cols-2">
      {visible.map((row) => <button key={row.id} type="button" onClick={() => onOpen(row.id)} className="group flex min-w-0 items-center gap-3 rounded-[20px] border border-[#ebedf0] bg-white p-4 text-left shadow-sm transition hover:border-[#ee0012] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ee0012]">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#fff0f1] text-lg font-black text-[#ee0012]">{(row.customer?.name || "ক").trim().charAt(0)}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2"><strong className="truncate text-sm sm:text-base">{row.customer?.name || "কাস্টমার"}</strong>{row.admin_unread_count > 0 && <span className="rounded-full bg-[#ee0012] px-2 py-0.5 text-[10px] font-bold text-white">{row.admin_unread_count} নতুন</span>}</div>
          <p className="mt-0.5 text-xs font-semibold text-[#ee0012]">{row.service_label}</p>
          <p className="mt-1 truncate text-sm text-[#667085]">{row.last_message_preview || "নতুন চ্যাট"}</p>
          <p className="mt-1 text-[11px] text-[#98a2b3]">{formatDateTime(row.last_message_at || row.created_at)}</p>
        </div>
        <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f6f7f9] text-lg text-[#667085] transition group-hover:bg-[#fff0f1] group-hover:text-[#ee0012]">›</span>
      </button>)}
    </div>
    {hasMore && <button type="button" disabled={loading} onClick={() => onListStateChange((current) => ({ ...current, page: current.page + 1 }))} className="w-full rounded-2xl border border-[#ee0012] bg-white px-4 py-3 text-sm font-bold text-[#ee0012] disabled:opacity-50">{loading ? "লোড হচ্ছে…" : "আরও চ্যাট দেখুন"}</button>}
  </div>;
}
