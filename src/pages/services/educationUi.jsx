/* eslint-disable react-refresh/only-export-components -- Shared education UI also exports style helpers. */
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

const CSS = `
@keyframes edu-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes edu-fade{from{opacity:0}to{opacity:1}}
@keyframes edu-up{from{transform:translateY(100%)}to{transform:none}}
@keyframes edu-side{from{transform:translateX(100%)}to{transform:none}}
@keyframes edu-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
.edu-rise{animation:edu-rise .4s cubic-bezier(.2,.8,.2,1) both}
.edu-fade{animation:edu-fade .25s ease both}
.edu-panel{animation:edu-up .32s cubic-bezier(.2,.9,.2,1) both}
@media (min-width:768px){.edu-panel{animation-name:edu-side}}
.edu-closing{opacity:0;transition:opacity .2s ease}
.edu-closing .edu-panel{translate:0 30px;transition:translate .2s ease}
.edu-shimmer{background:#eceef2;animation:edu-shimmer 1.3s ease-in-out infinite}
.edu-collapse{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s ease,visibility .3s;visibility:hidden}
.edu-collapse[data-open="true"]{grid-template-rows:1fr;visibility:visible}
.edu-collapse>div{overflow:hidden;min-height:0}
@media (prefers-reduced-motion:reduce){.edu-root *,.edu-sheet *,.edu-sheet,.edu-toast{animation:none!important;transition:none!important}}
`;

export const inputClass =
  "w-full min-h-[44px] rounded-xl border border-[#dbe2ec] bg-white px-3.5 py-2.5 text-base md:text-sm text-[#172033] outline-none transition focus:border-[#d51b31] focus:ring-4 focus:ring-[#d51b31]/10";

export function Btn({ tone = "soft", className = "", busy, disabled, children, ...props }) {
  const tones = {
    primary: "bg-[#d51b31] text-white hover:bg-[#b31427] shadow-sm shadow-red-900/20",
    soft: "border border-[#dbe2ec] bg-white text-[#33415c] hover:border-[#d51b31]/50 hover:text-[#b31427]",
    danger: "border border-red-200 bg-red-50 text-[#b31427] hover:bg-red-100",
  };
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || busy}
      className={`inline-flex min-h-[44px] md:min-h-[38px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition duration-150 hover:-translate-y-px active:translate-y-0 active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d51b31] disabled:pointer-events-none disabled:opacity-50 ${tones[tone]} ${className}`}
    >
      {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}

export function Pill({ value, label }) {
  const key = String(value || "").toLowerCase();
  const tone =
    { active: "bg-emerald-50 text-emerald-700", open: "bg-emerald-50 text-emerald-700", pending: "bg-amber-50 text-amber-700" }[key] ||
    "bg-slate-100 text-slate-600";
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold capitalize ${tone}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label || value || "-"}
    </span>
  );
}

export function Avatar({ src, name }) {
  return src ? (
    <img src={src} alt="" className="h-12 w-12 shrink-0 rounded-2xl object-cover" />
  ) : (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#fdecee] text-lg font-black text-[#b31427]">
      {(name || "T").slice(0, 1).toUpperCase()}
    </div>
  );
}

const SECTIONS = [
  ["teachers", "Teachers", "M12 12a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 0114 0"],
  ["requests", "Requests", "M4 5h16v11H9l-5 4V5z"],
  ["institutes", "Institutes", "M3 10l9-6 9 6M5 10v9h14v-9M10 19v-5h4v5"],
];

// Remembered across views so the indicator slides from the previous tab.
let lastTab = 0;

function Tabs({ active, onChange, mobile }) {
  const index = Math.max(0, SECTIONS.findIndex(([key]) => key === active));
  const [position, setPosition] = useState(lastTab);
  useEffect(() => {
    const timer = setTimeout(() => {
      setPosition(index);
      lastTab = index;
    }, 30);
    return () => clearTimeout(timer);
  }, [index]);
  return (
    <div className={`relative grid grid-cols-3 ${mobile ? "" : "w-[380px] rounded-2xl bg-[#eef1f6] p-1"}`}>
      <span
        aria-hidden="true"
        className={`absolute transition-transform duration-300 ease-out ${mobile ? "top-0 left-0 h-[3px] w-1/3 rounded-b-full bg-[#d51b31]" : "bottom-1 left-1 top-1 w-[calc((100%-8px)/3)] rounded-xl bg-white shadow-sm"}`}
        style={{ transform: `translateX(${position * 100}%)` }}
      />
      {SECTIONS.map(([key, label, path]) => (
        <button
          key={key}
          type="button"
          aria-current={active === key ? "page" : undefined}
          onClick={() => active !== key && onChange(key)}
          className={`relative flex items-center justify-center font-bold transition-colors ${mobile ? "h-16 flex-col gap-1 text-[11px]" : "h-10 gap-2 text-sm"} ${active === key ? "text-[#b31427]" : "text-[#64748b] hover:text-[#172033]"}`}
        >
          <svg viewBox="0 0 24 24" className={mobile ? "h-6 w-6" : "h-4 w-4"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={path} />
          </svg>
          {label}
        </button>
      ))}
    </div>
  );
}

/** Page frame: top tabs on desktop, app-style bottom bar on mobile. */
export function EducationShell({ active, onNavigate, title, description, actions, children }) {
  return (
    <div className="edu-root space-y-5 pb-24 md:pb-0">
      <style>{CSS}</style>
      <header className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-center md:justify-between">
        <div key={title} className="edu-rise">
          <h2 className="text-2xl font-black tracking-tight text-[#172033]">{title}</h2>
          <p className="mt-1 max-w-xl text-sm text-[#64748b]">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {actions}
          <nav className="hidden md:block" aria-label="Education sections">
            <Tabs active={active} onChange={onNavigate} />
          </nav>
        </div>
      </header>
      {children}
      {createPortal(
        <nav className="edu-root fixed inset-x-0 bottom-0 z-30 border-t border-[#e6eaf0] bg-white pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Education sections">
          <Tabs mobile active={active} onChange={onNavigate} />
        </nav>,
        document.body,
      )}
    </div>
  );
}

/** Bottom sheet on mobile, right-side drawer on desktop. */
export function Sheet({ title, subtitle, onClose, footer, children, wide }) {
  const [closing, setClosing] = useState(false);
  const close = useCallback(() => {
    setClosing(true);
    setTimeout(onClose, 200);
  }, [onClose]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  return createPortal(
    <div className={`edu-sheet edu-fade fixed inset-0 z-50 flex items-end justify-center bg-[#0f172a]/45 md:items-stretch md:justify-end ${closing ? "edu-closing" : ""}`} role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className={`edu-panel flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl md:max-h-none md:rounded-none md:rounded-l-3xl ${wide ? "md:max-w-3xl" : "md:max-w-xl"}`}>
        <div className="mx-auto mt-2 h-1.5 w-11 rounded-full bg-slate-200 md:hidden" />
        <div className="flex items-start justify-between gap-3 border-b border-[#eef1f6] px-5 py-4">
          <div className="min-w-0">
            <h3 className="break-words text-lg font-black text-[#172033]">{title}</h3>
            {subtitle && <div className="mt-1 text-xs text-[#64748b]">{subtitle}</div>}
          </div>
          <Btn onClick={close}>Close</Btn>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-[#eef1f6] px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Notice({ tone = "error", children }) {
  if (!children) return null;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`edu-rise rounded-2xl border px-4 py-3 text-sm font-semibold ${tone === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
      {children}
    </div>
  );
}

export function Skeletons({ count = 5 }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => <div key={i} className="edu-shimmer h-20 rounded-2xl" />)}
    </div>
  );
}

export function Empty({ title, hint }) {
  return (
    <div className="edu-rise rounded-2xl border border-dashed border-[#dbe2ec] bg-white px-6 py-12 text-center">
      <p className="font-black text-[#172033]">{title}</p>
      <p className="mt-1 text-sm text-[#64748b]">{hint}</p>
    </div>
  );
}

export const delay = (i) => ({ animationDelay: `${Math.min(i, 8) * 40}ms` });
