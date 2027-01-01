import { useEffect, useMemo, useState } from "react";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };

const ICONS = {
  grid: <><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></>,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.2A6.5 6.5 0 0 1 21.5 20" /></>,
  shield: <path d="M12 3 4.5 6v5.5c0 4.5 3 8 7.5 9.5 4.5-1.5 7.5-5 7.5-9.5V6L12 3Z" />,
  work: <><rect x="3" y="8" width="18" height="12" rx="2" /><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></>,
  store: <path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M10 20v-6h4v6" />,
  tag: <><path d="M3 12V4h8l10 10-8 8L3 12Z" /><circle cx="7.5" cy="8.5" r="1.2" /></>,
  file: <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" />,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
  drop: <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" />,
  flask: <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3M8 14h8" />,
  building: <path d="M5 21V4h14v17M9 8h2M13 8h2M9 12h2M13 12h2M10 21v-4h4v4M3 21h18" />,
  bed: <path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-8v5" />,
  plane: <path d="M22 3 2 11l7 3 3 7 10-18ZM9 14 22 3" />,
  utensils: <path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2.2 1.4-3 4-3 7h3v11" />,
  home: <path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6" />,
  book: <path d="M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2V5ZM20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2V5Z" />,
  truck: <><path d="M2 6h11v10H2zM13 9h4l3 3v4h-7" /><circle cx="6" cy="18" r="1.6" /><circle cx="17" cy="18" r="1.6" /></>,
  car: <><path d="M4 15l1.5-5A2 2 0 0 1 7.4 8.5h9.2a2 2 0 0 1 1.9 1.5L20 15M3 15h18v4H3z" /><circle cx="7.5" cy="17" r=".6" /><circle cx="16.5" cy="17" r=".6" /></>,
  boat: <path d="M3 17l2 3h14l2-3zM5 17v-6h14v6M9 11V7h6v4" />,
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />,
  alert: <path d="M12 3 2 20h20L12 3ZM12 10v4M12 17h.01" />,
  news: <path d="M4 4h13v16H6a2 2 0 0 1-2-2V4zM17 8h3v10a2 2 0 0 1-2 2M8 8h6M8 12h6M8 16h4" />,
  bell: <path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4l2-2zM10 21h4" />,
  refresh: <path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" />,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01" /></>,
  image: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.5" /><path d="M21 16l-5-5-8 8" /></>,
  chat: <path d="M4 5h16v11H9l-5 4V5z" />,
  card: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h3" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
  sparkles: <path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" />,
  flame: <path d="M12 3s5 4 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3 1-6 1-8Z" />,
  pill: <path d="M10.5 3.5l10 10a4.2 4.2 0 0 1-6 6l-10-10a4.2 4.2 0 0 1 6-6ZM8.5 8.5l6 6" />,
  cart: <><path d="M3 4h2l2 12h11l2-8H6" /><circle cx="9" cy="20" r="1" /><circle cx="17" cy="20" r="1" /></>,
  gift: <path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-3-5-2-4 0M12 7c2-3 5-2 4 0" />,
  map: <><path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11Z" /><circle cx="12" cy="10" r="2.4" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" /></>,
  wallet: <path d="M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zM3 7l12-3v3M17 14h2" />,
  bike: <><circle cx="6" cy="17" r="3" /><circle cx="18" cy="17" r="3" /><path d="M6 17l4-8h5l3 8M10 9H8" /></>,
  phone: <><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></>,
  headset: <path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H4zM17 14h3v5h-3z" />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" />,
  flag: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  dot: <circle cx="12" cy="12" r="3" />,
};

const RULES = [
  [/^dashboard$/, "grid"], [/^analytics$/, "chart"], [/^profile$/, "user"], [/^users$/, "users"],
  [/staff|admins/, "shield"], [/^workers/, "work"], [/^businesses/, "store"], [/^marketplace/, "tag"],
  [/^jobs/, "file"], [/^doctors/, "heart"], [/^diagnostics/, "flask"], [/^hospitals/, "building"],
  [/^hotels/, "bed"], [/^tours/, "plane"], [/^events/, "sparkles"], [/^restaurants/, "utensils"], [/^property/, "home"],
  [/^education/, "book"], [/^blood/, "drop"], [/^courier/, "truck"], [/^car-rental/, "car"],
  [/^launches/, "boat"], [/^electricity/, "bolt"], [/^emergency/, "alert"], [/^news/, "news"],
  [/^notices|^notifications/, "bell"], [/^updates/, "refresh"], [/^faqs/, "help"],
  [/banners/, "image"], [/home-service/, "grid"], [/^messages|support-tickets|order-support/, "chat"],
  [/support-settings/, "headset"], [/payment|income/, "wallet"], [/sms|email/, "mail"],
  [/telegram/, "plane"], [/^ai-social/, "sparkles"], [/^gas-/, "flame"], [/^medicine-/, "pill"],
  [/^food-/, "utensils"], [/market-shopping/, "cart"], [/referral/, "gift"], [/map|location/, "map"],
  [/^riders|rider-/, "bike"], [/app-version/, "phone"], [/^reviews/, "star"], [/^reports/, "flag"],
  [/^chat-/, "chat"], [/settings/, "settings"],
];

function iconFor(item) {
  const slug = item.slug || "";
  const hit = RULES.find(([re]) => re.test(slug));
  return ICONS[hit ? hit[1] : "dot"];
}

function Chevron({ open }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-4 w-4 transition-transform duration-300 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 8l5 5 5-5" />
    </svg>
  );
}

export default function Sidebar({ modules = [], activeKey = "dashboard", onSelect, onClose, mobile }) {
  const [search, setSearch] = useState("");
  const grouped = useMemo(() => {
    const map = new Map();
    const term = search.trim().toLocaleLowerCase();
    modules.forEach((mod) => {
      if (term && !`${mod.name || ""} ${mod.slug || ""}`.toLocaleLowerCase().includes(term)) return;
      const group = mod.group_name || "General";
      if (!map.has(group)) map.set(group, []);
      map.get(group).push(mod);
    });
    return Array.from(map.entries());
  }, [modules, search]);

  const activeGroup = useMemo(() => {
    const found = modules.find((mod) => mod.slug === activeKey);
    return found?.group_name || "Core";
  }, [activeKey, modules]);

  const [openGroups, setOpenGroups] = useState(() => new Set(["Core"]));

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setOpenGroups((previous) => new Set([...previous, activeGroup]));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeGroup]);

  const toggleGroup = (group) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  };

  return (
    <aside className={`sb flex h-full flex-col bg-white text-[#14171f] ${mobile ? "w-full" : "w-full"}`}>
      <div className="sb-rise flex items-center gap-3 px-5 pb-3 pt-5">
        <div className="sb-logo grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border border-[#e7e9ee] bg-white">
          <img src="/logo_bholavashi_square.png" alt="Bholabashi" className="h-8 w-8 object-contain" />
        </div>
        <div className="min-w-0 flex-1">
          <img src="/logo_bholavashi_landscape.png" alt="Bholabashi" className="h-6 max-w-[140px] object-contain object-left" />
          <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[#667085]">
            <span className="sb-live h-1.5 w-1.5 rounded-full bg-[#ee0012]" aria-hidden="true" />
            Secure Admin Console
          </p>
        </div>
        {mobile && (
          <button type="button" onClick={onClose} aria-label="মেনু বন্ধ করুন" className="ui-btn grid h-10 w-10 shrink-0 place-items-center rounded-[12px] border border-[#e7e9ee] text-xl text-[#14171f]">×</button>
        )}
      </div>

      <div className="sb-rise px-5 pb-3" style={{ "--d": "70ms" }}>
        <label className="sb-search relative block">
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9aa1ae]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="সেবা খুঁজুন"
            aria-label="অ্যাডমিন সেবা খুঁজুন"
            className="ui-input w-full rounded-[13px] border border-[#e7e9ee] bg-[#f6f7f9] py-2.5 pl-9 pr-3 text-sm"
          />
        </label>
      </div>

      <nav className="scrollbar-hidden flex-1 overflow-y-auto px-3 pb-6 pt-1">
        <div className="space-y-1">
          {grouped.map(([group, items], gi) => {
            const open = Boolean(search.trim()) || openGroups.has(group);
            const isActiveGroup = activeGroup === group;
            return (
              <div key={group} className="sb-rise" style={{ "--d": `${120 + gi * 35}ms` }}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group)}
                  aria-expanded={open}
                  className={`flex w-full items-center justify-between rounded-[12px] px-3 py-2.5 text-left transition-colors duration-200 ${
                    isActiveGroup ? "text-[#ee0012]" : "text-[#667085] hover:bg-[#f6f7f9] hover:text-[#14171f]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-[12.5px] font-semibold">{group}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${isActiveGroup ? "bg-[#ee0012] text-white" : "bg-[#f1f2f5] text-[#667085]"}`}>
                      {items.length}
                    </span>
                  </span>
                  <Chevron open={open} />
                </button>

                <div className={`grid transition-all duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <div className="overflow-hidden">
                    <div className="space-y-0.5 pb-2 pt-0.5">
                      {items.map((item, i) => {
                        const active = item.slug === activeKey;
                        return (
                          <button
                            key={item.slug}
                            type="button"
                            onClick={() => onSelect?.(item)}
                            data-active={active ? "true" : "false"}
                            aria-current={active ? "page" : undefined}
                            style={{ transitionDelay: open ? `${i * 22}ms` : "0ms" }}
                            className={`sb-item group relative flex w-full items-center gap-3 rounded-[12px] px-3 py-2 text-left text-[13.5px] ${open ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0"} ${
                              active ? "bg-[#fff1f2] font-semibold text-[#ee0012]" : "font-medium text-[#3a4252] hover:bg-[#f6f7f9]"
                            }`}
                          >
                            <span className="sb-bar" aria-hidden="true" />
                            <span className={`sb-ico grid h-8 w-8 shrink-0 place-items-center rounded-[10px] transition-colors duration-200 ${active ? "bg-[#ee0012] text-white" : "bg-[#f1f2f5] text-[#667085] group-hover:bg-white group-hover:text-[#ee0012]"}`}>
                              <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" {...S} aria-hidden="true">{iconFor(item)}</svg>
                            </span>
                            <span className="min-w-0 flex-1 truncate">{item.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {!grouped.length && <p className="px-3 py-6 text-center text-sm text-[#667085]">কোনো সেবা পাওয়া যায়নি</p>}
        </div>
      </nav>
    </aside>
  );
}
