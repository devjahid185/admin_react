import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiRequest } from "../../lib/api.js";
import MarketShoppingProducts from "./MarketShoppingProducts.jsx";
import { formatDateTime } from "../../lib/formatters.js";

const money = (value) => `৳${Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
const statusLabel = {
  pending: "Pending review", confirmed: "Confirmed", shopping: "Shopping",
  bill_ready: "Bill approval", approved: "Approved", on_the_way: "On the way",
  delivered: "Delivered", cancelled: "Cancelled", rejected: "Rejected",
};
const statusBn = statusLabel;
const FLOW = ["pending", "confirmed", "shopping", "bill_ready", "approved", "on_the_way", "delivered"];
const nextStatuses = {
  pending: ["confirmed", "rejected", "cancelled"], confirmed: ["shopping", "cancelled", "rejected"],
  shopping: ["bill_ready", "cancelled"], bill_ready: ["approved", "shopping", "cancelled"],
  approved: ["on_the_way", "cancelled"], on_the_way: ["delivered"],
};
const defaultSettings = {
  is_enabled: false, service_fee: 50, delivery_fee: 60, minimum_budget: 300,
  maximum_budget: 10000, maximum_items: 30, rider_earning: 60,
  delivery_slots: ["সকাল ১০টা - দুপুর ১২টা", "বিকাল ৫টা - সন্ধ্যা ৭টা"],
  service_notice: "", terms_notice: "",
};
const TABS = [["dashboard", "Dashboard"], ["products", "পণ্য"], ["orders", "Orders"], ["settings", "Settings"]];

const reduced = () => typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useCountUp(target, duration = 900) {
  const to = Number(target) || 0;
  const [value, setValue] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    if (reduced()) { prev.current = to; setValue(to); return undefined; }
    const from = prev.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const next = from + (to - from) * (1 - Math.pow(1 - p, 4));
      prev.current = next;
      setValue(next);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, duration]);
  return value;
}

function Counter({ value, format = (v) => String(Math.round(v)) }) {
  return <>{format(useCountUp(value))}</>;
}

/* ------------------------------------------------------------------ icons */
const PATHS = {
  refresh: "M20 11a8 8 0 10-2.3 5.7M20 4v7h-7",
  search: "M20 20l-4.2-4.2M11 17.5a6.5 6.5 0 100-13 6.5 6.5 0 000 13z",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6L6 18",
  edit: "M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4",
  trash: "M5 7h14M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3",
  phone: "M5 4.5h3l1.5 4-2 1.3a11 11 0 005.7 5.7l1.3-2 4 1.5v3a2 2 0 01-2 2A14.5 14.5 0 013 6.5a2 2 0 012-2z",
  pin: "M12 21s6.5-5.6 6.5-11a6.5 6.5 0 10-13 0C5.5 15.4 12 21 12 21zM12 12.2a2.4 2.4 0 100-4.8 2.4 2.4 0 000 4.8z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  box: "M4.5 7.5L12 3l7.5 4.5L12 12 4.5 7.5zM4.5 7.5v9L12 21l7.5-4.5v-9M12 12v9",
  truck: "M3 6.5h11v9H3zM14 9.5h4l3 3v3h-7M7 18.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 18.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z",
  alert: "M12 8.5v4.5m0 3.5h.01M10.3 4.2L2.8 17.2A2 2 0 004.5 20.2h15a2 2 0 001.7-3L13.7 4.2a2 2 0 00-3.4 0z",
  wallet: "M4 7.5h15a1.5 1.5 0 011.5 1.5v9A1.5 1.5 0 0119 19.5H5A1.5 1.5 0 013.5 18V7.5zM4 7.5l11-3.5v3.5M16.5 13.5h.01",
  store: "M4 9l1.5-5h13L20 9M4 9h16M4 9v11h16V9M9 20v-6h6v6",
  clock: "M12 7.5V12l3 2M12 20.5a8.5 8.5 0 100-17 8.5 8.5 0 000 17z",
  upload: "M12 16V5m0 0L8 9m4-4l4 4M5 19.5h14",
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  map: "M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4zM9 4v14M15 6v14",
  note: "M6 4.5h12v15H6zM9 9h6M9 13h6",
  bag: "M6 7h13l-1.4 8.2a2 2 0 01-2 1.6H9.2a2 2 0 01-2-1.6L5.4 4.5H3M9.5 20.2h.01M16.5 20.2h.01",
  star: "M12 3.5l2.6 5.3 5.9.9-4.25 4.15 1 5.85L12 16.9 6.75 19.7l1-5.85L3.5 9.7l5.9-.9L12 3.5z",
  user:"M12 12a4.2 4.2 0 100-8.4 4.2 4.2 0 000 8.4zM4.5 20.5a7.5 7.5 0 0115 0",
  bike:"M6 18.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM18 18.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM6 15l3-6h5l4 6M9 9L8 6H6M12 9l-1.5 6",
  doc:"M7 3.5h7l4 4v13H7zM14 3.5v4h4M9.5 12h5M9.5 15.5h5",
  shield: "M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3zM9 12l2.2 2.2L15.5 10",
};

function Icon({ name, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

/* ----------------------------------------------------------------- styles */
const css = `
.gx{--red:#e10613;--red-600:#c20510;--red-soft:#fdecee;--red-mid:#f9c7cc;--bg:#f4f6fa;--surface:#fff;--soft:#f6f8fb;--line:#e6e9f0;--line2:#d4d9e3;--ink:#0b1220;--text:#334155;--muted:#7a8699;--ok:#15803d;--ok-soft:#e8f6ee;--warn:#b45309;--warn-soft:#fdf3e1;--blue:#1d4ed8;--blue-soft:#e8f0fe;--violet:#6d28d9;--violet-soft:#f1eafe;--cyan:#0e7490;--cyan-soft:#e3f6fa;--indigo:#4338ca;--indigo-soft:#ebebfd;--ease:cubic-bezier(.2,.8,.2,1);--spring:cubic-bezier(.34,1.56,.64,1);color:var(--text)}
.gx *{box-sizing:border-box}
.gx a{text-decoration:none}
@keyframes gxRise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes gxFade{from{opacity:0}to{opacity:1}}
@keyframes gxOut{to{opacity:0}}
@keyframes gxModal{from{opacity:0;transform:translateY(24px) scale(.96)}to{opacity:1;transform:none}}
@keyframes gxModalOut{to{opacity:0;transform:translateY(12px) scale(.98)}}
@keyframes gxPop{from{opacity:0;transform:scale(.88)}to{opacity:1;transform:none}}
@keyframes gxSlide{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:none}}
@keyframes gxGrowX{from{transform:scaleX(0)}}
@keyframes gxSpin{to{transform:rotate(360deg)}}
@keyframes gxBlink{0%,100%{opacity:1}50%{opacity:.4}}
@keyframes gxFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes gxPing{0%{box-shadow:0 0 0 0 rgba(225,6,19,.45)}100%{box-shadow:0 0 0 9px rgba(225,6,19,0)}}
@keyframes gxToast{from{opacity:0;transform:translate(-50%,18px)}to{opacity:1;transform:translate(-50%,0)}}
@keyframes gxBar{from{transform:translateY(100%)}to{transform:none}}

.gx-page{display:flex;flex-direction:column;gap:20px}
.gx-reveal{animation:gxRise .55s var(--ease) calc(var(--d,0)*60ms) both}

/* header */
.gx-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:14px}
.gx-eyebrow{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:900;letter-spacing:.15em;text-transform:uppercase;color:var(--red)}
.gx-eyebrow::before{content:"";width:18px;height:3px;border-radius:3px;background:var(--red)}
.gx-title{margin:6px 0 0;font-size:28px;font-weight:900;letter-spacing:-.02em;color:var(--ink);animation:gxSlide .5s var(--ease) both}
.gx-sub{margin:4px 0 0;font-size:13.5px;font-weight:600;color:var(--muted)}
.gx-tools{display:flex;flex-wrap:wrap;align-items:center;gap:8px}

/* buttons + fields */
.gx-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;padding:0 16px;border:1px solid var(--line);border-radius:13px;background:var(--surface);color:var(--text);font-size:13.5px;font-weight:800;cursor:pointer;transition:all .22s var(--ease)}
.gx-btn:hover:not(:disabled){border-color:var(--red);background:var(--red-soft);color:var(--red);transform:translateY(-1px)}
.gx-btn:active:not(:disabled){transform:scale(.95)}
.gx-btn:disabled{opacity:.55;cursor:not-allowed}
.gx-btn.is-red{border-color:var(--red);background:var(--red);color:#fff}
.gx-btn.is-red:hover:not(:disabled){background:var(--red-600);border-color:var(--red-600);color:#fff;box-shadow:0 10px 22px rgba(225,6,19,.28)}
.gx-btn.is-sm{height:34px;padding:0 12px;font-size:12.5px;border-radius:11px}
.gx-btn.is-icon{width:42px;padding:0}
.gx-btn.is-danger{color:var(--red)}
.gx-btn .spin{animation:gxSpin .8s linear infinite;display:inline-flex}
.gx-field{display:block;font-size:12.5px;font-weight:800;color:var(--text)}
.gx-field>span{display:block;margin-bottom:6px}
.gx-field i{color:var(--red);font-style:normal}
.gx-in{width:100%;min-height:44px;padding:10px 13px;border:1px solid var(--line);border-radius:13px;background:var(--soft);color:var(--ink);font-size:14px;font-weight:600;outline:0;font-family:inherit;transition:all .2s}
.gx-in:hover{border-color:var(--line2)}
.gx-in:focus{border-color:var(--red);background:var(--surface);box-shadow:0 0 0 4px var(--red-soft)}
textarea.gx-in{min-height:96px;resize:vertical}
.gx-search{display:flex;align-items:center;gap:8px;height:42px;min-width:220px;padding:0 12px;border:1px solid var(--line);border-radius:13px;background:var(--surface);color:var(--muted);transition:all .2s}
.gx-search:focus-within{border-color:var(--red);box-shadow:0 0 0 4px var(--red-soft)}
.gx-search input{flex:1;min-width:0;border:0;outline:0;background:none;color:var(--ink);font-size:13.5px;font-weight:600}
.gx-grid2{display:grid;gap:14px}
@media(min-width:640px){.gx-grid2{grid-template-columns:1fr 1fr}.gx-span2{grid-column:span 2}}

/* switch */
.gx-sw{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:11px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface);cursor:pointer;transition:all .22s var(--ease)}
.gx-sw:hover{border-color:var(--line2)}
.gx-sw.is-on{border-color:var(--red-mid);background:var(--red-soft)}
.gx-sw b{font-size:13.5px;font-weight:800;color:var(--ink)}
.gx-sw small{display:block;margin-top:1px;font-size:11.5px;font-weight:600;color:var(--muted)}
.gx-sw input{position:absolute;opacity:0;pointer-events:none}
.gx-track{position:relative;flex-shrink:0;width:44px;height:26px;border-radius:99px;background:var(--line2);transition:background .25s}
.gx-sw.is-on .gx-track{background:var(--red)}
.gx-track::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.2);transition:transform .35s var(--spring)}
.gx-sw.is-on .gx-track::after{transform:translateX(18px)}

/* cards + kpi */
.gx-card{border:1px solid var(--line);border-radius:22px;background:var(--surface);box-shadow:0 1px 2px rgba(11,18,32,.03);transition:box-shadow .3s,border-color .3s,transform .3s var(--ease)}
.gx-card-h{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:18px 20px 14px}
.gx-card-h h3{margin:0;font-size:16px;font-weight:900;color:var(--ink)}
.gx-card-h p{margin:3px 0 0;font-size:12.5px;font-weight:600;color:var(--muted)}
.gx-card-b{padding:0 20px 20px}
.gx-kpis{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
.gx-kpi{position:relative;overflow:hidden;padding:18px;border:1px solid var(--line);border-radius:22px;background:var(--surface);transition:transform .3s var(--ease),box-shadow .3s,border-color .3s}
.gx-kpi:hover{transform:translateY(-4px);border-color:var(--line2);box-shadow:0 16px 36px rgba(11,18,32,.09)}
.gx-kpi::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--red);transform:scaleX(0);transform-origin:left;transition:transform .45s var(--ease)}
.gx-kpi:hover::after{transform:scaleX(1)}
.gx-kpi-ic{display:grid;place-items:center;width:42px;height:42px;border-radius:14px;background:var(--soft);color:var(--text);transition:all .35s var(--spring)}
.gx-kpi:hover .gx-kpi-ic{transform:rotate(-8deg) scale(1.1)}
.gx-kpi.t-red .gx-kpi-ic{background:var(--red-soft);color:var(--red)}
.gx-kpi.t-ok .gx-kpi-ic{background:var(--ok-soft);color:var(--ok)}
.gx-kpi.t-warn .gx-kpi-ic{background:var(--warn-soft);color:var(--warn)}
.gx-kpi.t-solid{border-color:var(--red);background:var(--red);color:#fff}
.gx-kpi.t-solid .gx-kpi-ic{background:rgba(255,255,255,.2);color:#fff}
.gx-kpi.t-solid .gx-kpi-v,.gx-kpi.t-solid .gx-kpi-l{color:#fff}
.gx-kpi.t-solid .gx-kpi-n{color:rgba(255,255,255,.85)}
.gx-kpi.t-solid::after{background:#fff}
.gx-kpi.is-alert .gx-kpi-ic{animation:gxPing 1.8s ease-out infinite}
.gx-kpi-l{margin-top:14px;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.gx-kpi-v{margin-top:4px;font-size:28px;font-weight:900;letter-spacing:-.02em;color:var(--ink);font-variant-numeric:tabular-nums}
.gx-kpi-n{margin-top:3px;font-size:12px;font-weight:650;color:var(--muted)}

/* pipeline */
.gx-pipe{display:flex;height:14px;gap:4px;overflow:hidden;border-radius:99px;background:var(--soft)}
.gx-pipe i{display:block;height:100%;border-radius:99px;transform-origin:left;animation:gxGrowX 1s var(--ease) both}
.gx-legend{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:14px}
.gx-legend span{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:var(--text)}
.gx-legend i{width:10px;height:10px;border-radius:4px}
.gx-legend b{color:var(--ink)}

/* badges */
.gx-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:99px;background:var(--soft);color:var(--text);font-size:11.5px;font-weight:850;text-transform:capitalize;white-space:nowrap}
.gx-badge::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.gx-b-pending,.gx-b-unpaid{background:var(--warn-soft);color:var(--warn)}
.gx-b-accepted{background:var(--blue-soft);color:var(--blue)}
.gx-b-preparing{background:var(--violet-soft);color:var(--violet)}
.gx-b-picked_up{background:var(--cyan-soft);color:var(--cyan)}
.gx-b-on_the_way{background:var(--indigo-soft);color:var(--indigo)}
.gx-b-delivered,.gx-b-active,.gx-b-available,.gx-b-paid,.gx-b-verified{background:var(--ok-soft);color:var(--ok)}
.gx-b-cancelled,.gx-b-inactive,.gx-b-disabled{background:var(--soft);color:var(--muted)}
.gx-b-rejected,.gx-b-suspended,.gx-b-failed,.gx-b-refunded{background:var(--red-soft);color:var(--red)}
.gx-b-promoted{background:var(--red-soft);color:var(--red)}

/* chips */
.gx-chips{display:flex;flex-wrap:wrap;gap:6px}
.gx-chip{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 13px;border:1px solid var(--line);border-radius:99px;background:var(--surface);color:var(--text);font-size:12.5px;font-weight:800;text-transform:capitalize;cursor:pointer;transition:all .22s var(--ease)}
.gx-chip:hover:not(:disabled){border-color:var(--red);color:var(--red)}
.gx-chip.is-on{border-color:var(--red);background:var(--red);color:#fff;transform:scale(1.03)}
.gx-chip:disabled{opacity:.5;cursor:not-allowed}

/* tables */
.gx-tw{overflow-x:auto}
.gx-table{width:100%;min-width:760px;border-collapse:collapse;text-align:left;font-size:13.5px}
.gx-table th{padding:13px 16px;background:var(--soft);font-size:11px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);white-space:nowrap}
.gx-table td{padding:14px 16px;border-top:1px solid var(--line);vertical-align:middle;transition:background .2s}
.gx-table tbody tr{animation:gxSlide .4s var(--ease) calc(var(--i,0)*35ms) both}
.gx-table tbody tr:hover td{background:var(--red-soft)}
.gx-table small{display:block;margin-top:2px;font-size:12px;font-weight:600;color:var(--muted)}
.gx-table b{font-weight:850;color:var(--ink)}
.gx-table a.tel{color:var(--red);font-weight:800}
.gx-table a.tel:hover{text-decoration:underline}
.gx-r{text-align:right}
.gx-acts{display:flex;align-items:center;justify-content:flex-end;gap:6px}

/* card grid */
.gx-cards{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(290px,1fr))}
.gx-item{position:relative;overflow:hidden;padding:16px;border:1px solid var(--line);border-radius:22px;background:var(--surface);animation:gxRise .5s var(--ease) calc(var(--i,0)*50ms) both;transition:transform .3s var(--ease),box-shadow .3s,border-color .3s}
.gx-item:hover{transform:translateY(-4px);border-color:var(--red);box-shadow:0 18px 38px rgba(11,18,32,.09)}
.gx-item-top{display:flex;align-items:flex-start;gap:12px}
.gx-thumb{display:grid;place-items:center;flex-shrink:0;width:60px;height:60px;overflow:hidden;border-radius:16px;background:var(--red-soft);color:var(--red)}
.gx-thumb img{width:100%;height:100%;object-fit:cover}
.gx-item h4{margin:0;font-size:15px;font-weight:900;color:var(--ink)}
.gx-item p{margin:3px 0 0;font-size:12.5px;font-weight:600;color:var(--muted)}
.gx-prices{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
.gx-prices div{padding:10px 12px;border-radius:14px;background:var(--soft)}
.gx-prices small{display:block;font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.gx-prices b{display:block;margin-top:2px;font-size:16px;font-weight:900;color:var(--ink)}
.gx-stock{margin-top:12px}
.gx-stock-row{display:flex;align-items:center;gap:10px;margin-top:7px;font-size:12px;font-weight:750;color:var(--text)}
.gx-stock-row span:first-child{width:46px;color:var(--muted)}
.gx-meter{flex:1;height:7px;border-radius:99px;background:var(--soft);overflow:hidden}
.gx-meter i{display:block;height:100%;border-radius:99px;background:var(--ok);transform-origin:left;animation:gxGrowX .9s var(--ease) both}
.gx-meter i.low{background:var(--warn)}
.gx-meter i.zero{background:var(--red)}
.gx-item-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}
.gx-contact{display:flex;flex-direction:column;gap:6px;margin-top:14px;font-size:13px;font-weight:650;color:var(--text)}
.gx-contact span{display:flex;align-items:flex-start;gap:8px}
.gx-contact svg{flex-shrink:0;margin-top:2px;color:var(--muted)}

/* pagination */
.gx-pager{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:14px 20px;border-top:1px solid var(--line);font-size:13px;font-weight:700;color:var(--muted)}
.gx-pages{display:flex;gap:6px}
.gx-pg{display:grid;place-items:center;min-width:36px;height:36px;padding:0 8px;border:1px solid var(--line);border-radius:11px;background:var(--surface);color:var(--text);font-size:13px;font-weight:800;cursor:pointer;transition:all .2s var(--ease)}
.gx-pg:hover:not(:disabled){border-color:var(--red);color:var(--red)}
.gx-pg.is-on{border-color:var(--red);background:var(--red);color:#fff}
.gx-pg:disabled{opacity:.4;cursor:not-allowed}

/* states */
.gx-empty{display:grid;justify-items:center;gap:8px;padding:44px 16px;text-align:center;font-size:14px;font-weight:700;color:var(--muted)}
.gx-empty svg{opacity:.5;animation:gxFloat 3s ease-in-out infinite}
.gx-sk{border-radius:16px;background:var(--line);animation:gxBlink 1.3s ease-in-out infinite}
.gx-alert{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px;border:1px solid var(--red-mid);border-radius:16px;background:var(--red-soft);color:var(--red);font-size:14px;font-weight:700;animation:gxRise .35s var(--ease) both}
.gx-alert button{border:0;background:none;color:var(--red);cursor:pointer;font-weight:900}
.gx-toast{position:fixed;left:50%;bottom:26px;z-index:200;display:flex;align-items:center;gap:10px;padding:12px 18px;border-radius:99px;background:var(--ink);color:#fff;font-size:13.5px;font-weight:800;box-shadow:0 16px 36px rgba(0,0,0,.3);animation:gxToast .4s var(--spring) both}
.gx-toast svg{color:#4ade80}
.gx-toast.is-err svg{color:#f87171}

/* modal */
.gx-ov{position:fixed;inset:0;z-index:120;display:grid;place-items:center;overflow-y:auto;padding:16px;background:rgba(11,18,32,.55);backdrop-filter:blur(6px);animation:gxFade .22s ease both}
.gx-ov.is-out{animation:gxOut .2s ease both}
.gx-modal{width:100%;max-width:720px;margin:auto;overflow:hidden;border-radius:26px;background:var(--bg);box-shadow:0 40px 100px rgba(0,0,0,.4);animation:gxModal .4s var(--spring) both}
.gx-modal.is-wide{max-width:1040px}
.gx-modal.is-sm{max-width:420px}
.gx-ov.is-out .gx-modal{animation:gxModalOut .2s var(--ease) both}
.gx-m-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px 22px;border-bottom:1px solid var(--line);background:var(--surface)}
.gx-m-head h3{margin:0;font-size:19px;font-weight:900;letter-spacing:-.01em;color:var(--ink)}
.gx-m-head p{margin:2px 0 0;font-size:12.5px;font-weight:600;color:var(--muted)}
.gx-m-body{max-height:calc(100vh - 170px);overflow-y:auto;padding:20px 22px}
.gx-m-foot{display:flex;justify-content:flex-end;gap:10px;padding:14px 22px;border-top:1px solid var(--line);background:var(--surface)}
.gx-sec{margin-bottom:16px;padding:16px;border:1px solid var(--line);border-radius:18px;background:var(--surface)}
.gx-sec h4{margin:0 0 14px;font-size:13px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.gx-confirm{padding:26px;text-align:center;background:var(--surface)}
.gx-confirm .ic{display:grid;place-items:center;width:58px;height:58px;margin:0 auto 14px;border-radius:18px;background:var(--red-soft);color:var(--red);animation:gxFloat 2.6s ease-in-out infinite}
.gx-confirm h3{margin:0;font-size:19px;font-weight:900;color:var(--ink)}
.gx-confirm p{margin:8px 0 20px;font-size:13.5px;line-height:1.55;font-weight:600;color:var(--muted)}
.gx-confirm .row{display:flex;justify-content:center;gap:10px}

/* upload */
.gx-drop{display:flex;align-items:center;gap:14px;padding:14px;border:1.5px dashed var(--line2);border-radius:16px;background:var(--soft);cursor:pointer;transition:all .22s var(--ease)}
.gx-drop:hover,.gx-drop.is-over{border-color:var(--red);background:var(--red-soft)}
.gx-drop input{display:none}
.gx-drop .pv{display:grid;place-items:center;flex-shrink:0;width:64px;height:64px;overflow:hidden;border-radius:14px;background:var(--surface);color:var(--red)}
.gx-drop .pv img{width:100%;height:100%;object-fit:cover}
.gx-drop b{display:block;font-size:13.5px;font-weight:850;color:var(--ink)}
.gx-drop small{display:block;margin-top:2px;font-size:12px;font-weight:600;color:var(--muted)}

/* order modal */
.gx-ostrip{display:grid;gap:10px;grid-template-columns:repeat(2,1fr);margin-bottom:16px}
@media(min-width:768px){.gx-ostrip{grid-template-columns:repeat(4,1fr)}}
.gx-os{padding:12px 14px;border:1px solid var(--line);border-radius:16px;background:var(--surface)}
.gx-os small{display:block;font-size:10.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.gx-os b{display:block;margin-top:5px;font-size:16px;font-weight:900;color:var(--ink)}
.gx-os.is-red{border-color:var(--red);background:var(--red)}
.gx-os.is-red small{color:rgba(255,255,255,.8)}
.gx-os.is-red b{color:#fff}
.gx-ogrid{display:grid;gap:16px}
@media(min-width:900px){.gx-ogrid{grid-template-columns:1.1fr .9fr}}
.gx-steps{display:flex;align-items:flex-start;margin-bottom:18px;overflow-x:auto;padding-bottom:4px}
.gx-step{position:relative;flex:1;min-width:74px;text-align:center}
.gx-step::before{content:"";position:absolute;top:15px;left:-50%;width:100%;height:3px;border-radius:3px;background:var(--line)}
.gx-step:first-child::before{display:none}
.gx-step.is-done::before,.gx-step.is-now::before{background:var(--red)}
.gx-dot{position:relative;z-index:1;display:grid;place-items:center;width:32px;height:32px;margin:0 auto;border:3px solid var(--line);border-radius:50%;background:var(--surface);color:var(--muted);font-size:11px;font-weight:900;transition:all .4s var(--spring)}
.gx-step.is-done .gx-dot{border-color:var(--red);background:var(--red);color:#fff}
.gx-step.is-now .gx-dot{border-color:var(--red);color:var(--red);animation:gxPing 1.8s ease-out infinite}
.gx-step span{display:block;margin-top:7px;font-size:11px;font-weight:800;text-transform:capitalize;color:var(--muted)}
.gx-step.is-done span,.gx-step.is-now span{color:var(--ink)}
.gx-info{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:8px 0;border-bottom:1px solid var(--line);font-size:13.5px}
.gx-info:last-child{border-bottom:0}
.gx-info span:first-child{flex-shrink:0;font-weight:700;color:var(--muted)}
.gx-info span:last-child{max-width:68%;text-align:right;font-weight:750;color:var(--ink);word-break:break-word}
.gx-line{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--line);animation:gxSlide .4s var(--ease) calc(var(--i,0)*50ms) both}
.gx-line:last-child{border-bottom:0}
.gx-line b{color:var(--ink)}
.gx-line p{margin:3px 0 0;font-size:12px;font-weight:600;color:var(--muted)}
.gx-saved{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:var(--ok);animation:gxPop .3s var(--spring)}

/* settings */
.gx-sgrid{display:grid;gap:18px}
@media(min-width:1100px){.gx-sgrid{grid-template-columns:1fr 1fr}}
.gx-slot{display:flex;gap:8px;animation:gxSlide .35s var(--ease) both}
.gx-savebar{position:sticky;bottom:16px;z-index:30;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px 12px 20px;border:1px solid var(--line2);border-radius:20px;background:var(--surface);box-shadow:0 18px 40px rgba(11,18,32,.18);animation:gxBar .4s var(--spring) both}
.gx-savebar span{display:flex;align-items:center;gap:10px;font-size:13.5px;font-weight:800;color:var(--ink)}
.gx-savebar .dirty{width:9px;height:9px;border-radius:50%;background:var(--red);animation:gxBlink 1.2s ease-in-out infinite}


.gx-modal.is-xl{max-width:1240px}
.gx-b-approved,.gx-b-online,.gx-b-resolved{background:var(--ok-soft);color:var(--ok)}
.gx-b-blocked{background:var(--red-soft);color:var(--red)}
.gx-b-offline,.gx-b-closed,.gx-b-draft,.gx-b-expired{background:var(--soft);color:var(--muted)}
.gx-b-busy,.gx-b-open{background:var(--warn-soft);color:var(--warn)}
.gx-b-reviewing{background:var(--blue-soft);color:var(--blue)}
.rx-ic{padding:14px 16px;border:1px solid var(--line);border-radius:16px;background:var(--soft);animation:gxRise .5s var(--ease) calc(var(--i,0)*50ms) both;transition:transform .25s var(--ease),border-color .25s}
.rx-ic:hover{transform:translateY(-3px);border-color:var(--line2)}
.rx-ic small{display:block;font-size:11.5px;font-weight:800;opacity:.75}
.rx-ic b{display:block;margin-top:4px;font-size:19px;font-weight:900;word-break:break-word}
.rx-ic.t-red{background:var(--red-soft);border-color:var(--red-mid);color:var(--red)}
.rx-ic.t-ok{background:var(--ok-soft);border-color:#c9ebd6;color:var(--ok)}
.rx-ic.t-warn{background:var(--warn-soft);border-color:#f3dcb0;color:var(--warn)}
.rx-ic.t-blue{background:var(--blue-soft);border-color:#c7d8fb;color:var(--blue)}
.rx-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(190px,1fr))}
.rx-av{display:grid;place-items:center;flex-shrink:0;width:54px;height:54px;border-radius:18px;background:var(--red);color:#fff;font-size:18px;font-weight:900;position:relative;transition:transform .35s var(--spring)}
.gx-item:hover .rx-av{transform:rotate(-6deg) scale(1.08)}
.rx-av i{position:absolute;right:-3px;bottom:-3px;width:15px;height:15px;border:3px solid var(--surface);border-radius:50%;background:var(--muted)}
.rx-av i.on{background:#22c55e;animation:gxPing 1.8s ease-out infinite}
.rx-av i.busy{background:#f59e0b}
.rx-mini{display:grid;gap:8px;grid-template-columns:repeat(3,1fr);margin-top:14px}
.rx-mini div{padding:10px 12px;border-radius:14px;background:var(--soft)}
.rx-mini small{display:block;font-size:10.5px;font-weight:800;letter-spacing:.06em;color:var(--muted)}
.rx-mini b{display:block;margin-top:3px;font-size:13.5px;font-weight:900;color:var(--ink)}
.rx-tabs{display:flex;gap:6px;overflow-x:auto;padding:12px 22px;border-bottom:1px solid var(--line);background:var(--surface)}
.rx-tabs .gx-chip{flex-shrink:0;text-transform:none}
.rx-pane{animation:gxRise .4s var(--ease) both}
.rx-split{display:grid;gap:16px}
@media(min-width:1000px){.rx-split{grid-template-columns:.85fr 1.15fr}}
.rx-bar{height:10px;border-radius:99px;background:var(--soft);overflow:hidden}
.rx-bar i{display:block;height:100%;border-radius:99px;transform-origin:left;animation:gxGrowX .9s var(--ease) both}
.rx-cells{display:grid;overflow:hidden;border:1px solid var(--line);border-radius:18px;gap:1px;background:var(--line)}
@media(min-width:760px){.rx-cells{grid-template-columns:repeat(3,1fr)}}
.rx-cell{padding:16px;background:var(--soft)}
.rx-cell small{display:block;font-size:12px;font-weight:800;color:var(--muted)}
.rx-cell b{display:block;margin-top:4px;font-size:24px;font-weight:900;color:var(--ink)}
.rx-cell.t-ok{background:var(--ok-soft)}.rx-cell.t-ok small,.rx-cell.t-ok b{color:var(--ok)}
.rx-cell.t-blue{background:var(--blue-soft)}.rx-cell.t-blue small,.rx-cell.t-blue b{color:var(--blue)}
.rx-cell.t-red{background:var(--red-soft)}.rx-cell.t-red small,.rx-cell.t-red b{color:var(--red)}
.rx-formula{margin-top:14px;padding:12px 16px;border:1.5px dashed var(--line2);border-radius:14px;background:var(--soft);font-size:13px;font-weight:650;line-height:1.6;color:var(--text)}
.rx-live{display:inline-flex;align-items:center;gap:7px;font-size:11px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:var(--red)}
.rx-live i{width:9px;height:9px;border-radius:50%;background:var(--red);animation:gxPing 1.5s ease-out infinite}
.rx-map{width:100%;height:300px;margin-top:14px;border:1px solid var(--line);border-radius:18px}
.rx-pts{display:grid;gap:8px;margin-top:14px;grid-template-columns:repeat(auto-fill,minmax(190px,1fr))}
.rx-pts a{display:block;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--soft);font-size:12px;font-weight:800;color:var(--text);transition:all .2s var(--ease)}
.rx-pts a:hover{border-color:var(--red);background:var(--red-soft);color:var(--red);transform:translateY(-2px)}
.rx-pts a span{display:block;margin-top:2px;font-weight:600;color:var(--muted)}
.rx-doc{overflow:hidden;border:1px solid var(--line);border-radius:18px;background:var(--surface);animation:gxRise .5s var(--ease) calc(var(--i,0)*60ms) both;transition:transform .3s var(--ease),box-shadow .3s}
.rx-doc:hover{transform:translateY(-4px);box-shadow:0 16px 34px rgba(11,18,32,.1)}
.rx-doc .im{display:block;height:170px;overflow:hidden;background:var(--soft)}
.rx-doc .im img{width:100%;height:100%;object-fit:cover;transition:transform .5s var(--ease)}
.rx-doc:hover .im img{transform:scale(1.07)}
.rx-doc .pdf{display:grid;place-items:center;height:170px;background:var(--red-soft);color:var(--red);font-size:13px;font-weight:900}
.rx-doc .bd{padding:14px}
.rx-doc h5{margin:0;font-size:14px;font-weight:900;color:var(--ink)}
.rx-doc p{margin:3px 0 0;font-size:12px;font-weight:600;color:var(--muted)}
.rx-note{margin-top:14px;padding:14px;border-radius:14px;background:var(--soft);font-size:13px;font-weight:600;line-height:1.8;color:var(--text)}
.rx-note b{color:var(--ink)}
.rx-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.rx-search{min-width:min(100%,320px)}


.gx-b-confirmed{background:var(--blue-soft);color:var(--blue)}
.gx-b-shopping{background:var(--violet-soft);color:var(--violet)}
.gx-b-bill_ready{background:var(--warn-soft);color:var(--warn)}
.mk-seg{position:relative;display:inline-grid;grid-template-columns:repeat(4,1fr);padding:4px;border:1px solid var(--line);border-radius:16px;background:var(--surface)}
.mk-seg button{position:relative;z-index:1;min-width:104px;height:38px;border:0;border-radius:12px;background:none;color:var(--muted);font-size:13.5px;font-weight:850;cursor:pointer;transition:color .25s}
.mk-seg button.on{color:#fff}
.mk-seg button:not(.on):hover{color:var(--red)}
.mk-ind{position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px)/4);border-radius:12px;background:var(--red);transition:transform .45s var(--spring)}
@media(max-width:540px){.mk-seg{width:100%}.mk-seg button{min-width:0;padding:0 4px;font-size:12px}}
.mk-dim{opacity:.55;transition:opacity .25s;pointer-events:none}
.mk-recpt{position:relative;display:block;overflow:hidden;border-radius:16px;background:var(--soft);cursor:zoom-in;border:0;padding:0;width:100%}
.mk-recpt img{display:block;width:100%;max-height:380px;object-fit:contain;transition:transform .5s var(--ease)}
.mk-recpt:hover img{transform:scale(1.04)}
.mk-recpt span{position:absolute;right:10px;bottom:10px;padding:6px 11px;border-radius:99px;background:rgba(11,18,32,.75);color:#fff;font-size:12px;font-weight:800}
.mk-zoom{display:grid;place-items:center;padding:14px;background:#0b1220}
.mk-zoom img{max-width:100%;max-height:82vh;border-radius:12px;animation:gxPop .35s var(--spring) both}
.mk-bought{margin-top:6px;padding:7px 10px;border-radius:10px;background:var(--ok-soft);color:var(--ok);font-size:12px;font-weight:750}
.mk-flow{display:flex;flex-wrap:wrap;gap:8px}
.mk-money{display:grid;gap:12px}

@media(prefers-reduced-motion:reduce){
  .gx *,.gx *::before,.gx *::after{animation-duration:.001ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.001ms!important}
}
`;

/* ------------------------------------------------------------ primitives */
function Badge({ value }) {
  const key = String(value || "-");
  return <span className={`gx-badge gx-b-${key}`}>{statusBn[key] || key.replaceAll("_", " ")}</span>;
}

function Switch({ checked, onChange, label, hint }) {
  return (
    <label className={`gx-sw ${checked ? "is-on" : ""}`}>
      <span><b>{label}</b>{hint ? <small>{hint}</small> : null}</span>
      <input type="checkbox" checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} />
      <span className="gx-track" />
    </label>
  );
}

function Field({ label, required, children }) {
  return <label className="gx-field"><span>{label}{required ? <i> *</i> : null}</span>{children}</label>;
}

function TextInput({ label, onChange, required, ...rest }) {
  return <Field label={label} required={required}><input className="gx-in" required={required} onChange={(e) => onChange(e.target.value)} {...rest} /></Field>;
}

function SelectField({ label, value, onChange, children, required, ...rest }) {
  return <Field label={label} required={required}><select className="gx-in" value={value} required={required} onChange={(e) => onChange(e.target.value)} {...rest}>{children}</select></Field>;
}

function TextArea({ label, value, onChange }) {
  return <Field label={label} required><textarea required className="gx-in" value={value} onChange={(e) => onChange(e.target.value)} /></Field>;
}

function Panel({ title, children, index = 0 }) {
  return <section className="gx-sec gx-reveal" style={{ "--d": index }}><h4>{title}</h4>{children}</section>;
}

function Info({ label, value }) {
  return <div className="gx-info"><span>{label}</span><span>{value}</span></div>;
}

function Empty({ icon = "box", children }) {
  return <div className="gx-empty"><Icon name={icon} size={38} /><span>{children}</span></div>;
}

function Skeleton({ rows = 5 }) {
  return <div style={{ display: "grid", gap: 10, padding: 16 }} aria-hidden="true">{Array.from({ length: rows }).map((_, i) => <div key={i} className="gx-sk" style={{ height: 54, animationDelay: `${i * 80}ms` }} />)}</div>;
}

function Modal({ title, subtitle, children, footer, onClose, wide = false, small = false, xl = false }) {
  const [closing, setClosing] = useState(false);
  const timer = useRef(null);
  const close = useCallback(() => {
    if (closing) return;
    if (reduced()) { onClose(); return; }
    setClosing(true);
    timer.current = setTimeout(onClose, 200);
  }, [closing, onClose]);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [close]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className={`gx gx-ov ${closing ? "is-out" : ""}`} role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className={`gx-modal ${wide ? "is-wide" : ""} ${xl ? "is-xl" : ""} ${small ? "is-sm" : ""}`}>
        {title ? (
          <div className="gx-m-head">
            <div><h3>{title}</h3>{subtitle ? <p>{subtitle}</p> : null}</div>
            <button type="button" className="gx-btn is-icon is-sm" onClick={close} aria-label="Close"><Icon name="close" size={18} /></button>
          </div>
        ) : null}
        {children}
        {footer}
      </div>
    </div>
  );
}

function ConfirmDialog({ title, text, confirmLabel = "Delete", icon = "trash", busy, onCancel, onConfirm }) {
  return (
    <Modal small onClose={onCancel}>
      <div className="gx-confirm">
        <div className="ic"><Icon name={icon} size={26} /></div>
        <h3>{title}</h3>
        <p>{text}</p>
        <div className="row">
          <button type="button" className="gx-btn" onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className="gx-btn is-red" onClick={onConfirm} disabled={busy}>{busy ? "Working..." : confirmLabel}</button>
        </div>
      </div>
    </Modal>
  );
}

function Pager({ meta, onPage }) {
  if (meta.last_page <= 1) return null;
  const { current_page: cur, last_page: last } = meta;
  const pages = [];
  for (let p = Math.max(1, cur - 2); p <= Math.min(last, cur + 2); p += 1) pages.push(p);
  return (
    <div className="gx-pager">
      <span>Page {cur} of {last} · {meta.total} records</span>
      <div className="gx-pages">
        <button type="button" className="gx-pg" disabled={cur <= 1} onClick={() => onPage(cur - 1)} aria-label="Previous"><Icon name="left" size={16} /></button>
        {pages.map((p) => <button key={p} type="button" className={`gx-pg ${p === cur ? "is-on" : ""}`} onClick={() => onPage(p)}>{p}</button>)}
        <button type="button" className="gx-pg" disabled={cur >= last} onClick={() => onPage(cur + 1)} aria-label="Next"><Icon name="right" size={16} /></button>
      </div>
    </div>
  );
}

function Kpi({ icon, label, value, format, note, tone = "slate", alert = false, index = 0 }) {
  return (
    <div className={`gx-kpi t-${tone} ${alert ? "is-alert" : ""} gx-reveal`} style={{ "--d": index }}>
      <span className="gx-kpi-ic"><Icon name={icon} size={21} /></span>
      <div className="gx-kpi-l">{label}</div>
      <div className="gx-kpi-v"><Counter value={value} format={format} /></div>
      <div className="gx-kpi-n">{note}</div>
    </div>
  );
}

function StockRow({ label, value }) {
  const n = Number(value || 0);
  const pct = Math.min(100, (n / 30) * 100);
  return (
    <div className="gx-stock-row">
      <span>{label}</span>
      <div className="gx-meter"><i className={n === 0 ? "zero" : n <= 5 ? "low" : ""} style={{ width: `${Math.max(n === 0 ? 4 : 6, pct)}%` }} /></div>
      <span>{n}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ parts */
function OrderTable({ orders, onOpen, loading = false }) {
  if (!orders.length) return <Empty icon="bag">No market shopping requests yet.</Empty>;
  return (
    <div className={`gx-tw ${loading ? "mk-dim" : ""}`}>
      <table className="gx-table">
        <thead>
          <tr><th>Order</th><th>Customer</th><th>Items</th><th>Budget / total</th><th>Status</th><th>Shopper</th><th /></tr>
        </thead>
        <tbody>
          {orders.map((o, i) => (
            <tr key={o.id} style={{ "--i": Math.min(i, 14) }}>
              <td><b>{o.order_no}</b><small>{formatDateTime(o.created_at)}</small></td>
              <td>{o.receiver_name}<small>{o.receiver_phone}</small></td>
              <td><b>{o.items?.length || 0}</b></td>
              <td>{o.maximum_budget == null ? "পণ্য checkout" : money(o.maximum_budget)}<small>{o.grand_total == null ? "Bill pending" : money(o.grand_total)}</small></td>
              <td><Badge value={o.status} /></td>
              <td>{o.rider?.name || <span style={{ color: "var(--muted)" }}>Unassigned</span>}</td>
              <td><div className="gx-acts"><button type="button" className="gx-btn is-sm" onClick={() => onOpen(o.id)}>View</button></div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function NumberField({ label, value, onChange, ...rest }) {
  return <TextInput label={label} type="number" value={value} onChange={(v) => onChange(Number(v))} {...rest} />;
}

/* ------------------------------------------------------------------- page */
export default function MarketShoppingAdminPage({ token }) {
  const [tab, setTab] = useState("dashboard");
  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [settings, setSettings] = useState(defaultSettings);
  const [savedSettings, setSavedSettings] = useState(JSON.stringify(defaultSettings));
  const [riders, setRiders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [confirmStatus, setConfirmStatus] = useState(null);
  const [zoom, setZoom] = useState(false);
  const toastTimer = useRef(null);

  const notify = useCallback((text, isErr = false) => {
    setToast({ text, isErr, id: Date.now() });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    const t = setTimeout(() => setSearch(typed), 350);
    return () => clearTimeout(t);
  }, [typed]);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [dash, orderData, settingData, riderData] = await Promise.all([
        apiRequest("/admin/market-shopping/dashboard", { token }),
        apiRequest(`/admin/market-shopping/orders?per_page=100&search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`, { token }),
        apiRequest("/admin/market-shopping/settings", { token }),
        apiRequest("/admin/resources/riders?per_page=100", { token }),
      ]);
      setDashboard(dash); setOrders(orderData?.data || []);
      const next = { ...defaultSettings, ...(settingData?.settings || {}) };
      setSettings(next); setSavedSettings(JSON.stringify(next));
      setRiders(riderData?.data || []);
    } catch (e) { setError(e.message || "Unable to load market shopping data."); }
    finally { setLoading(false); }
  }, [token, search, status]);
  useEffect(() => { load(); }, [load]);

  const openOrder = async (id) => {
    setError("");
    try { setSelected(await apiRequest(`/admin/market-shopping/orders/${id}`, { token })); }
    catch (e) { setError(e.message); }
  };
  const updateOrder = async (body) => {
    if (!selected) return;
    setSaving(true);
    try {
      const data = await apiRequest(`/admin/market-shopping/orders/${selected.id}`, { method: "PUT", token, body });
      setSelected(data.order); await load();
      notify("Order updated");
    } catch (e) { setError(e.message); notify(e.message || "Update failed", true); }
    finally { setSaving(false); }
  };
  const assignRider = async (riderId) => {
    setSaving(true);
    try {
      await apiRequest(`/admin/market-shopping/orders/${selected.id}/assign-rider`, { method: "POST", token, body: { rider_id: riderId || null } });
      await openOrder(selected.id); await load();
      notify(riderId ? "Shopper assigned" : "Shopper removed");
    } catch (e) { setError(e.message); notify(e.message || "Could not assign", true); }
    finally { setSaving(false); }
  };
  const saveSettings = async (event) => {
    event.preventDefault(); setSaving(true);
    try {
      const payload = { ...settings, delivery_slots: (settings.delivery_slots || []).filter(Boolean) };
      const data = await apiRequest("/admin/market-shopping/settings", { method: "PUT", token, body: payload });
      setSettings(data.settings); await load();
      notify("Settings saved");
    } catch (e) { setError(e.message); notify(e.message || "Could not save", true); }
    finally { setSaving(false); }
  };

  const summary = dashboard?.summary || {};
  const filtered = useMemo(() => orders, [orders]);
  const dirty = JSON.stringify(settings) !== savedSettings;
  const firstLoad = loading && !dashboard;
  const tabIndex = TABS.findIndex(([k]) => k === tab);

  const total = Number(summary.orders_total || 0);
  const known = Number(summary.orders_pending || 0) + Number(summary.orders_active || 0) + Number(summary.orders_delivered || 0);
  const pipe = [
    ["Pending", Number(summary.orders_pending || 0), "#b45309"],
    ["Active", Number(summary.orders_active || 0), "#e10613"],
    ["Delivered", Number(summary.orders_delivered || 0), "#15803d"],
    ["Cancelled / rejected", Math.max(0, total - known), "#aab3c2"],
  ];
  const pipeTotal = pipe.reduce((a, p) => a + p[1], 0) || 1;
  const marketVal = Number(summary.market_value_delivered || 0);
  const serviceRev = Number(summary.service_revenue_delivered || 0);
  const moneyMax = Math.max(marketVal, serviceRev, 1);
  const set = (k) => (v) => setSettings((s) => ({ ...s, [k]: v }));
  const slots = settings.delivery_slots || [];
  const riderOptions = riders.filter((r) => r.account_status === "active" && r.kyc_status === "approved");
  const canNext = selected ? nextStatuses[selected.status] || [] : [];
  const stepAt = selected ? FLOW.indexOf(selected.status) : -1;

  return (
    <div className="gx gx-page">
      <style>{css}</style>

      <header className="gx-head gx-reveal">
        <div>
          <div className="gx-eyebrow">Personal shopper service</div>
          <h2 className="gx-title">Market Shopping</h2>
          <p className="gx-sub">Lists, budgets, receipts, shopper assignment and final bill approval.</p>
        </div>
        <div className="mk-seg" role="tablist">
          <i className="mk-ind" style={{ transform: `translateX(${tabIndex * 100}%)` }} />
          {TABS.map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{label}</button>
          ))}
        </div>
      </header>

      {error ? (
        <div className="gx-alert" role="alert"><span>{error}</span><button type="button" onClick={() => setError("")}>Dismiss</button></div>
      ) : null}

      {firstLoad ? (
        <>
          <div className="gx-kpis">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="gx-sk" style={{ height: 150, borderRadius: 22, animationDelay: `${i * 90}ms` }} />)}</div>
          <div className="gx-sk" style={{ height: 220, borderRadius: 22 }} />
        </>
      ) : null}

      {/* -------------------------------------------------- dashboard */}
      {!firstLoad && tab === "dashboard" ? (
        <div className="gx-page" key="dash">
          <div className="gx-kpis">
            <Kpi index={0} icon="bag" label="Total requests" value={summary.orders_total || 0} note="All time" />
            <Kpi index={1} icon="clock" label="Pending review" value={summary.orders_pending || 0} note="Needs action" tone="warn" alert={Number(summary.orders_pending) > 0} />
            <Kpi index={2} icon="truck" label="Active shopping" value={summary.orders_active || 0} note="In progress" tone="red" />
            <Kpi index={3} icon="check" label="Delivered" value={summary.orders_delivered || 0} note="Completed" tone="ok" />
            <Kpi index={4} icon="wallet" label="Delivered market value" value={marketVal} format={money} note="Goods purchased" />
            <Kpi index={5} icon="star" label="Service revenue" value={serviceRev} format={money} note="Fees earned" tone="solid" />
          </div>

          <div className="gx-sgrid">
            <section className="gx-card gx-reveal" style={{ "--d": 6 }}>
              <div className="gx-card-h"><div><h3>Request pipeline</h3><p>How all requests are distributed.</p></div></div>
              <div className="gx-card-b">
                <div className="gx-pipe">
                  {pipe.filter((p) => p[1] > 0).map((p, i) => <i key={p[0]} title={`${p[0]}: ${p[1]}`} style={{ width: `${(p[1] / pipeTotal) * 100}%`, background: p[2], animationDelay: `${i * 120}ms` }} />)}
                </div>
                <div className="gx-legend">{pipe.map((p) => <span key={p[0]}><i style={{ background: p[2] }} />{p[0]} <b>{p[1]}</b></span>)}</div>
              </div>
            </section>

            <section className="gx-card gx-reveal" style={{ "--d": 7 }}>
              <div className="gx-card-h"><div><h3>Delivered value</h3><p>Customer goods vs. our service revenue.</p></div></div>
              <div className="gx-card-b mk-money">
                <div>
                  <div className="gx-stock-row" style={{ marginTop: 0 }}><span style={{ width: 96 }}>Market value</span><div className="rx-bar"><i style={{ width: `${Math.max(3, (marketVal / moneyMax) * 100)}%`, background: "var(--ink)" }} /></div><span style={{ width: 90, textAlign: "right" }}>{money(marketVal)}</span></div>
                  <div className="gx-stock-row"><span style={{ width: 96 }}>Service fees</span><div className="rx-bar"><i style={{ width: `${Math.max(3, (serviceRev / moneyMax) * 100)}%`, background: "var(--red)", animationDelay: ".15s" }} /></div><span style={{ width: 90, textAlign: "right" }}>{money(serviceRev)}</span></div>
                </div>
              </div>
            </section>
          </div>

          <section className="gx-card gx-reveal" style={{ "--d": 8, overflow: "hidden" }}>
            <div className="gx-card-h"><div><h3>Recent requests</h3><p>Latest activity from customers.</p></div></div>
            <OrderTable orders={dashboard?.recent_orders || []} onOpen={openOrder} />
          </section>
        </div>
      ) : null}

      {/* ----------------------------------------------------- orders */}
      {!firstLoad && tab === "products" ? <MarketShoppingProducts token={token} /> : null}
      {!firstLoad && tab === "orders" ? (
        <section className="gx-card gx-reveal" key="orders" style={{ overflow: "hidden" }}>
          <div className="gx-card-h">
            <div><h3>All market requests</h3><p>{filtered.length} shown</p></div>
            <div className="gx-tools">
              <label className="gx-search"><Icon name="search" size={16} /><input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Order, customer, phone…" /></label>
              <button type="button" className="gx-btn" onClick={load} disabled={loading}><span className={loading ? "spin" : ""} style={{ display: "inline-flex" }}><Icon name="refresh" size={16} /></span> Refresh</button>
            </div>
          </div>
          <div className="gx-card-b" style={{ paddingTop: 0 }}>
            <div className="gx-chips">
              <button type="button" className={`gx-chip ${status === "" ? "is-on" : ""}`} onClick={() => setStatus("")}>All</button>
              {Object.entries(statusLabel).map(([k, v]) => <button key={k} type="button" className={`gx-chip ${status === k ? "is-on" : ""}`} onClick={() => setStatus(k)}>{v}</button>)}
            </div>
          </div>
          <OrderTable orders={filtered} onOpen={openOrder} loading={loading} />
        </section>
      ) : null}

      {/* --------------------------------------------------- settings */}
      {!firstLoad && tab === "settings" ? (
        <form onSubmit={saveSettings} key="settings" style={{ display: "grid", gap: 18 }}>
          <div className="gx-sgrid">
            <Panel index={0} title="Service">
              <div style={{ display: "grid", gap: 14 }}>
                <Switch label="Enable market shopping" hint="Customers can submit new requests. The app shortcut is also controlled from Home Services." checked={Boolean(settings.is_enabled)} onChange={set("is_enabled")} />
                <div className="gx-grid2">
                  <NumberField label="Service fee" min="0" value={settings.service_fee} onChange={set("service_fee")} />
                  <NumberField label="Rider earning per delivery" min="0" value={settings.rider_earning} onChange={set("rider_earning")} />
                </div>
                <div style={{ padding: 14, borderRadius: 14, background: "#eff8ff", border: "1px solid #bfdbfe", color: "#1e3a5f", lineHeight: 1.55 }}>
                  <div style={{ fontWeight: 800, marginBottom: 3 }}>Delivery fee is automatic</div>
                  <div style={{ fontSize: 13 }}>
                    Market orders use the same live delivery pricing as Food Delivery: Bhola municipality inside, outside, and long-distance rates. Manage those rates from Food Delivery Settings.
                  </div>
                </div>
              </div>
            </Panel>

            <Panel index={1} title="Budget and limits">
              <div className="gx-grid2">
                <NumberField label="Minimum budget" min="0" value={settings.minimum_budget} onChange={set("minimum_budget")} />
                <NumberField label="Maximum budget" min="0" value={settings.maximum_budget} onChange={set("maximum_budget")} />
                <NumberField label="Maximum list items" min="1" max="100" value={settings.maximum_items} onChange={set("maximum_items")} />
              </div>
            </Panel>

            <Panel index={2} title="Delivery slots">
              <div style={{ display: "grid", gap: 10 }}>
                {slots.map((slot, i) => (
                  <div key={i} className="gx-slot">
                    <input className="gx-in" value={slot} placeholder="e.g. সকাল ১০টা - দুপুর ১২টা" onChange={(e) => { const next = [...slots]; next[i] = e.target.value; set("delivery_slots")(next); }} />
                    <button type="button" className="gx-btn is-icon is-danger" aria-label="Remove slot" onClick={() => set("delivery_slots")(slots.filter((_, x) => x !== i))}><Icon name="close" size={16} /></button>
                  </div>
                ))}
                <div><button type="button" className="gx-btn is-sm" onClick={() => set("delivery_slots")([...slots, ""])}><Icon name="plus" size={14} /> Add slot</button></div>
              </div>
            </Panel>

            <Panel index={3} title="Customer notices">
              <div style={{ display: "grid", gap: 14 }}>
                <Field label="Customer service notice"><textarea className="gx-in" value={settings.service_notice || ""} onChange={(e) => set("service_notice")(e.target.value)} /></Field>
                <Field label="Terms shown before order"><textarea className="gx-in" value={settings.terms_notice || ""} onChange={(e) => set("terms_notice")(e.target.value)} /></Field>
              </div>
            </Panel>
          </div>

          <div className="gx-savebar">
            <span>{dirty ? <><i className="dirty" />Unsaved changes</> : <span className="gx-saved"><Icon name="check" size={15} />All changes saved</span>}</span>
            <div className="gx-tools">
              {dirty ? <button type="button" className="gx-btn" onClick={() => setSettings(JSON.parse(savedSettings))} disabled={saving}>Discard</button> : null}
              <button type="submit" className="gx-btn is-red" disabled={saving || !dirty}>{saving ? "Saving…" : "Save settings"}</button>
            </div>
          </div>
        </form>
      ) : null}

      {/* ------------------------------------------------ order modal */}
      {selected ? (
        <Modal xl title={selected.order_no} subtitle={formatDateTime(selected.created_at)} onClose={() => setSelected(null)}>
          <div className="gx-m-body">
            <div className="gx-ostrip">
              <div className="gx-os"><small>Status</small><b><Badge value={selected.status} /></b></div>
              <div className="gx-os"><small>{selected.maximum_budget == null ? "Checkout type" : "Maximum budget"}</small><b>{selected.maximum_budget == null ? "পণ্য checkout" : money(selected.maximum_budget)}</b></div>
              <div className="gx-os"><small>Market total</small><b>{selected.actual_market_total == null ? "—" : money(selected.actual_market_total)}</b></div>
              <div className="gx-os is-red"><small>Grand total</small><b>{selected.grand_total == null ? "—" : money(selected.grand_total)}</b></div>
            </div>

            {stepAt >= 0 ? (
              <div className="gx-steps">
                {FLOW.map((st, i) => {
                  const cls = i < stepAt ? "is-done" : i === stepAt ? "is-now" : "";
                  return (
                    <div key={st} className={`gx-step ${cls}`}>
                      <div className="gx-dot">{i < stepAt ? <Icon name="check" size={14} /> : i + 1}</div>
                      <span>{statusLabel[st]}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="gx-alert" style={{ marginBottom: 16 }}><span>This request was {String(selected.status).replaceAll("_", " ")}.</span></div>
            )}

            <div className="gx-ogrid">
              <div style={{ alignContent: "start" }}>
                <Panel index={0} title="Shopping list">
                  {(selected.items || []).map((item, i) => (
                    <div className="gx-line" key={item.id} style={{ "--i": i }}>
                      <div>
                        <b>{item.name}</b>
                        <p>{item.requested_quantity} {item.requested_unit}{item.preference ? ` · ${item.preference}` : ""}</p>
                        {item.purchased_name ? <div className="mk-bought">Bought: {item.purchased_name} {item.purchased_quantity} {item.purchased_unit}</div> : null}
                      </div>
                      <b>{item.actual_price == null ? "—" : money(item.actual_price)}</b>
                    </div>
                  ))}
                  {!(selected.items || []).length ? <Empty icon="note">No items</Empty> : null}
                </Panel>

                {selected.receipt_url ? (
                  <Panel index={1} title="Purchase receipt">
                    <button type="button" className="mk-recpt" onClick={() => setZoom(true)} aria-label="Zoom receipt">
                      <img src={selected.receipt_url} alt="Receipt" />
                      <span>Click to enlarge</span>
                    </button>
                  </Panel>
                ) : null}
              </div>

              <div style={{ alignContent: "start" }}>
                <Panel index={2} title="Customer and delivery">
                  <Info label="Name" value={selected.receiver_name} />
                  <Info label="Phone" value={<a href={`tel:${selected.receiver_phone}`} style={{ color: "var(--red)", fontWeight: 800 }}>{selected.receiver_phone}</a>} />
                  <Info label="Address" value={selected.delivery_address} />
                  <Info label="Slot" value={`${selected.delivery_date} · ${selected.delivery_slot}`} />
                  <Info label="Substitution" value={selected.allow_substitution ? "Allowed" : "Not allowed"} />
                  {selected.delivery_map_url ? <div style={{ marginTop: 12 }}><a className="gx-btn is-sm" href={selected.delivery_map_url} target="_blank" rel="noreferrer"><Icon name="map" size={14} /> Open delivery map</a></div> : null}
                </Panel>

                <Panel index={3} title="Shopper assignment">
                  <SelectField label="Assigned shopper" value={selected.rider_id || ""} onChange={assignRider} disabled={saving}>
                    <option value="">Not assigned</option>
                    {riderOptions.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.phone}</option>)}
                  </SelectField>
                </Panel>

                <Panel index={4} title="Financials">
                  <Info label="Market total" value={selected.actual_market_total == null ? "—" : money(selected.actual_market_total)} />
                  <Info label="Service fee" value={money(selected.service_fee)} />
                  <Info label="Delivery fee" value={money(selected.delivery_fee)} />
                  {selected.delivery_distance_km != null ? <Info label="Route distance" value={`${Number(selected.delivery_distance_km).toFixed(2)} km`} /> : null}
                  {selected.delivery_charge_label ? <Info label="Delivery pricing" value={selected.delivery_charge_label} /> : null}
                  <Info label="Grand total" value={<b style={{ color: "var(--red)", fontSize: 18 }}>{selected.grand_total == null ? "—" : money(selected.grand_total)}</b>} />
                  <Info label="Rider earning" value={money(selected.rider_earning)} />
                </Panel>

                {canNext.length > 0 ? (
                  <Panel index={5} title="Update workflow">
                    <div className="mk-flow">
                      {canNext.map((x) => {
                        const bad = x === "cancelled" || x === "rejected";
                        const good = x === "confirmed" || x === "approved" || x === "delivered";
                        return (
                          <button key={x} type="button" className={`gx-btn ${good ? "is-red" : ""} ${bad ? "is-danger" : ""}`} disabled={saving} onClick={() => (bad ? setConfirmStatus(x) : updateOrder({ status: x }))}>
                            {good ? <Icon name="check" size={15} /> : null}{statusLabel[x]}
                          </button>
                        );
                      })}
                    </div>
                  </Panel>
                ) : null}
              </div>
            </div>
          </div>
        </Modal>
      ) : null}

      {zoom && selected?.receipt_url ? (
        <Modal wide title="Purchase receipt" onClose={() => setZoom(false)}>
          <div className="mk-zoom"><img src={selected.receipt_url} alt="Receipt" /></div>
        </Modal>
      ) : null}

      {confirmStatus ? (
        <ConfirmDialog
          icon="alert"
          title={`${statusLabel[confirmStatus]} this request?`}
          text="The customer will be notified and this action usually cannot be undone."
          confirmLabel={`Yes, ${String(statusLabel[confirmStatus]).toLowerCase()}`}
          busy={saving}
          onCancel={() => setConfirmStatus(null)}
          onConfirm={async () => { const s = confirmStatus; setConfirmStatus(null); await updateOrder({ status: s }); }}
        />
      ) : null}

      {toast ? <div key={toast.id} className={`gx-toast ${toast.isErr ? "is-err" : ""}`} role="status"><Icon name={toast.isErr ? "alert" : "check"} size={16} />{toast.text}</div> : null}
    </div>
  );
}
