const icons = {
  home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z" />,
  orders: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9 8h6M9 12h6" /></>,
  menu: <><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" /></>,
};

function NavIcon({ name }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}

export default function MobileAdminNav({ modules, activeKey, onSelect, onMenu }) {
  const allowed = new Set(modules.map((item) => item.slug));
  const orderModules = ["food-orders", "gas-orders", "medicine-orders", "support-tickets"];
  const homeSlug = allowed.has("dashboard")
    ? "dashboard"
    : modules.find((item) => item.slug !== "profile" && !orderModules.includes(item.slug))?.slug;
  const ordersSlug = orderModules.find((slug) => allowed.has(slug));
  const items = [
    homeSlug && { key: homeSlug, label: "হোম", icon: "home" },
    ordersSlug && { key: ordersSlug, label: "অর্ডার", icon: "orders" },
    { key: "menu", label: "সব সেবা", icon: "menu", action: onMenu },
    allowed.has("profile") && { key: "profile", label: "প্রোফাইল", icon: "profile" },
  ].filter(Boolean);

  return <nav className="mobile-admin-nav md:hidden" aria-label="অ্যাডমিন দ্রুত নেভিগেশন">
    {items.map((item) => <button
      key={item.key}
      type="button"
      className={activeKey === item.key ? "is-active" : ""}
      aria-current={activeKey === item.key ? "page" : undefined}
      onClick={item.action || (() => onSelect?.({ slug: item.key }))}
    >
      <NavIcon name={item.icon} />
      <span>{item.label}</span>
    </button>)}
  </nav>;
}
