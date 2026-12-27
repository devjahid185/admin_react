import { useEffect, useMemo, useRef, useState } from "react";
import Button from "../../components/Button.jsx";
import { apiRequest } from "../../lib/api.js";
import { formatDateTime } from "../../lib/formatters.js";

export default function OrderSupportChatsPage({ token }) {
  const [rows, setRows] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [customerTyping, setCustomerTyping] = useState(false);
  const bottomRef = useRef(null);
  const typingTimer = useRef(null);
  const typingSent = useRef(false);

  const loadList = async () => {
    try {
      const data = await apiRequest("/admin/order-support-chats?per_page=100", { token });
      setRows(data.data || []);
    } finally { setLoading(false); }
  };
  const loadThread = async (id, afterId = null) => {
    const path = `/admin/order-support-chats/${id}/messages${afterId ? `?after_id=${afterId}` : ""}`;
    const data = await apiRequest(path, { token });
    const fresh = data.data || [];
    setMessages((prev) => afterId ? [...prev, ...fresh.filter((m) => !prev.some((old) => old.id === m.id))] : fresh);
  };
  const open = async (row) => {
    setActive(row);
    setMessages([]);
    await loadThread(row.id);
  };

  useEffect(() => { loadList(); }, [token]);
  useEffect(() => {
    if (!active?.id) return undefined;
    const timer = setInterval(() => {
      const last = messages[messages.length - 1]?.id;
      loadThread(active.id, last).catch(() => {});
      apiRequest(`/admin/order-support-chats/${active.id}/typing-status`, { token }).then((r) => setCustomerTyping(r?.is_typing === true)).catch(() => {});
      loadList().catch(() => {});
    }, 1000);
    return () => clearInterval(timer);
  }, [active?.id, messages.length, messages[messages.length - 1]?.id, token]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);
  useEffect(() => () => { if (typingTimer.current) clearTimeout(typingTimer.current); }, []);

  const setTyping = (value) => {
    if (!active?.id || typingSent.current === value) return;
    typingSent.current = value;
    apiRequest(`/admin/order-support-chats/${active.id}/typing`, { method: "POST", token, body: { is_typing: value } }).catch(() => {});
  };
  const onChange = (value) => {
    setText(value);
    if (!value.trim()) return setTyping(false);
    setTyping(true);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => setTyping(false), 700);
  };
  const send = async () => {
    if (!active?.id || !text.trim() || sending) return;
    setSending(true);
    try {
      const data = await apiRequest(`/admin/order-support-chats/${active.id}/messages`, { method: "POST", token, body: { message: text.trim() } });
      if (data?.data) setMessages((prev) => [...prev, data.data]);
      setText(""); setTyping(false); loadList();
    } finally { setSending(false); }
  };
  const unread = useMemo(() => rows.reduce((total, row) => total + Number(row.admin_unread_count || 0), 0), [rows]);

  return <div className="grid min-h-[72vh] gap-4 lg:grid-cols-[330px_minmax(0,1fr)]">
    <aside className="overflow-hidden rounded-[20px] border border-[#dfe6ef] bg-white shadow-sm">
      <div className="border-b border-[#edf1f6] p-4"><h2 className="font-black text-[#17251F]">অর্ডার সাপোর্ট চ্যাট</h2><p className="mt-1 text-xs text-[#64748b]">{unread ? `${unread} টি নতুন কথোপকথন` : "সব কথোপকথন দেখা হয়েছে"}</p></div>
      <div className="max-h-[65vh] overflow-y-auto">
        {loading ? <p className="p-4 text-sm text-[#64748b]">লোড হচ্ছে...</p> : rows.length === 0 ? <p className="p-4 text-sm text-[#64748b]">এখনো কোনো অর্ডার সাপোর্ট চ্যাট নেই।</p> : rows.map((row) => <button key={row.id} onClick={() => open(row)} className={`w-full border-b border-[#f0f3f7] p-4 text-left transition ${active?.id === row.id ? "bg-[#eaf7f1]" : "hover:bg-[#f8fafc]"}`}>
          <div className="flex items-center justify-between gap-2"><span className="font-bold text-[#17251F]">{row.customer?.name || "কাস্টমার"}</span><div className="flex items-center gap-1"><span className="rounded-full bg-[#eef4f2] px-2 py-0.5 text-[10px] font-bold text-[#047857]">{row.service_type === "medicine" ? "Medicine" : "Food"}</span>{Number(row.admin_unread_count || 0) > 0 && <span className="min-w-5 rounded-full bg-[#d91f2b] px-1.5 py-0.5 text-center text-[10px] font-black text-white">{row.admin_unread_count}</span>}</div></div>
          <p className="mt-1 text-xs font-semibold text-[#64748b]">{row.order_label}</p><p className="mt-2 line-clamp-2 text-xs text-[#4b5a65]">{row.last_message_preview || "নতুন সাপোর্ট চ্যাট"}</p>
        </button>)}</div>
    </aside>
    <section className="flex min-h-[600px] flex-col overflow-hidden rounded-[20px] border border-[#dfe6ef] bg-[#f6f8f5] shadow-sm">
      {!active ? <div className="m-auto text-center text-[#64748b]"><div className="text-4xl">💬</div><p className="mt-3 font-semibold">একটি অর্ডার চ্যাট নির্বাচন করুন</p></div> : <>
        <header className="flex items-center justify-between border-b border-[#e1e9e4] bg-white px-5 py-4"><div><h3 className="font-black text-[#17251F]">{active.customer?.name || "কাস্টমার"}</h3><p className="mt-1 text-xs text-[#64748b]">{active.order_label} · {active.customer?.phone || ""}</p></div><span className="rounded-full bg-[#eaf7f1] px-3 py-1 text-xs font-bold text-[#047857]">লাইভ সাপোর্ট</span></header>
        <div className="flex-1 overflow-y-auto p-4">{messages.map((message) => <div key={message.id} className={`mb-3 flex ${message.sender_type === "admin" ? "justify-end" : "justify-start"}`}><div className={`max-w-[78%] rounded-2xl px-3 py-2 text-sm ${message.sender_type === "admin" ? "rounded-br-md bg-[#00765B] text-white" : "rounded-bl-md border border-[#e1e9e4] bg-white text-[#17251F]"}`}><p className="whitespace-pre-wrap">{message.message}</p>{message.attachment_url && <a className="mt-2 block text-xs underline" href={message.attachment_url} target="_blank" rel="noreferrer">{message.attachment_name || "সংযুক্ত ফাইল"}</a>}<p className={`mt-1 text-[10px] ${message.sender_type === "admin" ? "text-white/70" : "text-[#7c8a83]"}`}>{formatDateTime(message.created_at)}{message.sender_type === "admin" ? message.read_at ? " · Seen" : message.delivered_at ? " · Delivered" : " · Sent" : ""}</p></div></div>)}{customerTyping && <p className="text-xs font-medium text-[#64748b]">কাস্টমার লিখছেন…</p>}<div ref={bottomRef} /></div>
        <footer className="border-t border-[#e1e9e4] bg-white p-3"><div className="flex gap-2"><textarea rows="1" value={text} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="কাস্টমারকে উত্তর লিখুন" className="min-h-11 flex-1 resize-none rounded-xl border border-[#dfe6ef] px-3 py-2 text-sm outline-none focus:border-[#00765B]"/><Button onClick={send} disabled={sending || !text.trim()}>{sending ? "পাঠানো হচ্ছে" : "পাঠান"}</Button></div></footer>
      </>}
    </section>
  </div>;
}
