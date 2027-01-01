import { useEffect, useRef, useState } from "react";
import { apiRequest, apiUpload } from "../../lib/api.js";
import { formatDateTime } from "../../lib/formatters.js";

export default function ServiceChatDetailPage({ chatId, token, isSuper, service, onBack }) {
  const [thread, setThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const lastId = useRef(0);
  const alive = useRef(true);
  const bottom = useRef(null);
  const fileInput = useRef(null);
  const typingTimer = useRef(null);
  const recorder = useRef(null);
  const recordingStream = useRef(null);

  useEffect(() => {
    alive.current = true;
    let interval;
    const loadMessages = async (after = 0) => {
      const result = await apiRequest(`/admin/service-chats/${chatId}/messages${after ? `?after_id=${after}` : ""}`, { token });
      if (!alive.current) return;
      const fresh = result.data || [];
      setMessages((previous) => after
        ? [...previous, ...fresh.filter((item) => !previous.some((old) => old.id === item.id))]
        : fresh);
      if (fresh.length) lastId.current = fresh[fresh.length - 1].id;
    };
    const start = async () => {
      try {
        const result = await apiRequest(`/admin/service-chats/${chatId}`, { token });
        if (!alive.current) return;
        if (result.data?.service_type !== service) throw new Error("এই চ্যাটটি অন্য সেবার।");
        setThread(result.data);
        await loadMessages();
        if (!alive.current) return;
        interval = window.setInterval(() => {
          loadMessages(lastId.current).catch(() => {});
          apiRequest(`/admin/service-chats/${chatId}/typing-status`, { token })
            .then((response) => { if (alive.current) setTyping(response.is_typing === true); })
            .catch(() => {});
        }, 1500);
      } catch (err) {
        if (alive.current) setError(err.message || "চ্যাট লোড করা যায়নি।");
      } finally {
        if (alive.current) setLoading(false);
      }
    };
    start();
    return () => {
      alive.current = false;
      window.clearInterval(interval);
      window.clearTimeout(typingTimer.current);
      if (recorder.current && recorder.current.state !== "inactive") {
        recorder.current.onstop = null;
        recorder.current.stop();
      }
      recordingStream.current?.getTracks().forEach((track) => track.stop());
    };
  }, [chatId, token, service]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const onText = (value) => {
    setText(value);
    apiRequest(`/admin/service-chats/${chatId}/typing`, { method: "POST", token, body: { is_typing: Boolean(value.trim()) } }).catch(() => {});
    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => {
      apiRequest(`/admin/service-chats/${chatId}/typing`, { method: "POST", token, body: { is_typing: false } }).catch(() => {});
    }, 1800);
  };

  const send = async (file = null) => {
    if (busy || (!text.trim() && !file)) return;
    setBusy(true);
    setError("");
    try {
      const path = `/admin/service-chats/${chatId}/messages`;
      const result = file
        ? await apiUpload(path, { token, formData: (() => {
          const form = new FormData();
          if (text.trim()) form.append("message", text.trim());
          form.append("file", file);
          return form;
        })() })
        : await apiRequest(path, { method: "POST", token, body: { message: text.trim() } });
      if (!alive.current) return;
      if (result?.data) {
        setMessages((previous) => previous.some((item) => item.id === result.data.id) ? previous : [...previous, result.data]);
        lastId.current = Math.max(lastId.current, result.data.id);
      }
      setText("");
      if (fileInput.current) fileInput.current.value = "";
      window.clearTimeout(typingTimer.current);
      apiRequest(`/admin/service-chats/${chatId}/typing`, { method: "POST", token, body: { is_typing: false } }).catch(() => {});
    } catch (err) {
      if (alive.current) setError(err.message || "মেসেজ পাঠানো যায়নি।");
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const toggleRecord = async () => {
    if (recording) {
      recorder.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStream.current = stream;
      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"]
        .find((type) => MediaRecorder.isTypeSupported(type));
      const media = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      const chunks = [];
      media.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      media.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        recordingStream.current = null;
        if (!alive.current) return;
        if (!chunks.length) { setError("রেকর্ড করা অডিও পাওয়া যায়নি।"); return; }
        const type = media.mimeType || mime || "audio/webm";
        const extension = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
        send(new File(chunks, `voice-${Date.now()}.${extension}`, { type }));
      };
      recorder.current = media;
      media.start();
      setRecording(true);
    } catch {
      recordingStream.current?.getTracks().forEach((track) => track.stop());
      recordingStream.current = null;
      setError("মাইক্রোফোন চালু করা যায়নি। ব্রাউজারের অনুমতি দেখুন।");
    }
  };

  return <div className="mx-auto max-w-5xl text-[#17212b]">
    <section className="flex h-[calc(100dvh-205px)] min-h-[480px] flex-col overflow-hidden rounded-[22px] border border-[#e9eaef] bg-white shadow-sm md:h-[calc(100dvh-180px)]">
      <header className="flex shrink-0 items-center gap-3 border-b border-[#f0f0f2] bg-white p-3 sm:p-4">
        <button type="button" onClick={onBack} aria-label="চ্যাট তালিকায় ফিরুন" className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#fff0f1] text-2xl font-semibold text-[#ee0012] transition hover:bg-[#ffe1e4]">‹</button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-black sm:text-lg">{thread?.customer?.name || (loading ? "চ্যাট লোড হচ্ছে…" : "কাস্টমার")}</h2>
          <p className="truncate text-xs font-medium text-[#ee0012]">{thread?.service_label || "সেবার চ্যাট"}{thread?.customer?.phone ? ` · ${thread.customer.phone}` : ""}</p>
        </div>
        {thread?.customer?.phone && <a href={`tel:${thread.customer.phone}`} aria-label="কাস্টমারকে কল করুন" className="rounded-full border border-[#e9eaef] px-3 py-2 text-xs font-bold text-[#ee0012]">কল করুন</a>}
      </header>

      {error && <p role="alert" className="shrink-0 border-b border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      <div className="min-h-0 flex-1 overflow-y-auto bg-[#f8f9fb] px-3 py-4 sm:px-6" aria-label="চ্যাটের মেসেজ">
        {loading && <p className="text-center text-sm text-[#667085]">মেসেজ লোড হচ্ছে…</p>}
        {!loading && messages.length === 0 && <p className="py-12 text-center text-sm text-[#667085]">এখনো কোনো মেসেজ নেই।</p>}
        <div className="space-y-3">
          {messages.map((message) => {
            const mine = message.sender_type === "admin";
            const mime = message.attachment_mime || "";
            return <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[88%] rounded-[18px] px-3 py-2.5 text-sm shadow-sm sm:max-w-[72%] ${mine ? "rounded-br-md bg-[#ee0012] text-white" : "rounded-bl-md border border-[#ebedf0] bg-white"}`}>
                {message.message && <p className="whitespace-pre-wrap break-words leading-6">{message.message}</p>}
                {message.attachment_url && mime.startsWith("image/") && <a href={message.attachment_url} target="_blank" rel="noreferrer"><img src={message.attachment_url} alt={message.attachment_name || "চ্যাটের ছবি"} className="mt-2 max-h-72 max-w-full rounded-xl object-contain" /></a>}
                {message.attachment_url && mime.startsWith("audio/") && <audio className="mt-2 max-w-full" controls preload="metadata" src={message.attachment_url} />}
                {message.attachment_url && !/^(image|audio)\//.test(mime) && <a href={message.attachment_url} target="_blank" rel="noreferrer" className="underline">{message.attachment_name || "ফাইল দেখুন"}</a>}
                <p className={`mt-1.5 text-[10px] ${mine ? "text-white/70" : "text-[#98a2b3]"}`}>{formatDateTime(message.created_at)}{isSuper && message.replied_by ? ` · উত্তর: ${message.replied_by}` : ""}</p>
              </div>
            </div>;
          })}
        </div>
        {typing && <p className="mt-3 text-xs font-semibold text-[#ee0012]">কাস্টমার লিখছেন…</p>}
        <div ref={bottom} />
      </div>

      <footer className="shrink-0 border-t border-[#f0f0f2] bg-white p-2.5 sm:p-3">
        <div className="flex items-end gap-2">
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif,audio/*" className="hidden" onChange={(event) => { if (event.target.files?.[0]) send(event.target.files[0]); }} />
          <button type="button" aria-label="ছবি বা অডিও যোগ করুন" onClick={() => fileInput.current?.click()} disabled={busy} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#fff0f1] text-2xl text-[#ee0012] disabled:opacity-50">＋</button>
          <button type="button" aria-label={recording ? "রেকর্ড শেষ করুন" : "ভয়েস রেকর্ড করুন"} onClick={toggleRecord} disabled={busy} className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg disabled:opacity-50 ${recording ? "bg-[#ee0012] text-white" : "bg-[#fff0f1] text-[#ee0012]"}`}>{recording ? "■" : "🎙"}</button>
          <textarea rows="1" value={text} onChange={(event) => onText(event.target.value)} placeholder="উত্তর লিখুন…" className="max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-xl border border-[#e6e8ed] px-3 py-2.5 text-sm outline-none focus:border-[#ee0012]" />
          <button type="button" disabled={busy || !text.trim()} onClick={() => send()} className="h-11 shrink-0 rounded-xl bg-[#ee0012] px-3 text-sm font-bold text-white disabled:opacity-50 sm:px-5">পাঠান</button>
        </div>
      </footer>
    </section>
  </div>;
}
