import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Button from "../components/Button.jsx";
import Sidebar from "../components/Sidebar.jsx";
import MobileAdminNav from "../components/MobileAdminNav.jsx";
import { enhanceMobileContent } from "../lib/enhanceMobileContent.js";
import "../mobile-admin.css";

function PageLoader() {
  return (
    <div className="page-loader" role="status" aria-label="Loading">
      <span className="page-loader-bar" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skel h-28 rounded-[18px]" style={{ animationDelay: `${i * 120}ms` }} />
        ))}
      </div>
      <div className="skel mt-4 h-64 rounded-[18px]" />
    </div>
  );
}

export default function DashboardLayout({
  title,
  subtitle,
  onLogout,
  modules = [],
  activeKey = "dashboard",
  onSelectModule,
  tourOnly = false,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const closeTimer = useRef(0);
  const contentRef = useRef(null);

  const openDrawer = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setDrawerMounted(true);
    setSidebarOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setSidebarOpen(false);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setDrawerMounted(false), 240);
  }, []);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    const root = contentRef.current;
    if (!root) return undefined;
    let frame = 0;
    const update = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => enhanceMobileContent(root));
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeDrawer();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen, closeDrawer]);

  useEffect(() => {
    contentRef.current?.scrollTo?.({ top: 0 });
  }, [activeKey]);

  return (
    <div className="admin-shell h-screen overflow-hidden bg-[#f6f7f9] text-[#14171f]">
      <div className="admin-side hidden md:block fixed inset-y-0 left-0 z-30 w-[288px] border-r border-[#e7e9ee] bg-white">
        <Sidebar modules={modules} activeKey={activeKey} onSelect={onSelectModule} />
      </div>

      {drawerMounted && (
        <div className="drawer-root fixed inset-0 z-50 md:hidden" data-open={sidebarOpen ? "true" : "false"} role="dialog" aria-modal="true" aria-label="অ্যাডমিন মেনু" id="mobile-admin-drawer">
          <button type="button" aria-label="Close sidebar" className="drawer-scrim absolute inset-0 bg-slate-950/40" onClick={closeDrawer} />
          <div className="mobile-admin-drawer drawer-panel absolute left-0 top-0 h-full w-[304px] max-w-[88vw] border-r border-[#e7e9ee] bg-white">
            <Sidebar
              modules={modules}
              activeKey={activeKey}
              mobile
              onClose={closeDrawer}
              onSelect={(item) => {
                onSelectModule?.(item);
                closeDrawer();
              }}
            />
          </div>
        </div>
      )}

      <main className="admin-main flex h-screen min-w-0 flex-col md:pl-[288px]">
        <header className="admin-topbar relative shrink-0 border-b border-[#e7e9ee] bg-white px-4 py-3.5 md:px-7">
          <span key={activeKey} className="route-bar" aria-hidden="true" />
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-[#ee0012]">Admin Panel</p>
              <h1 key={`t-${activeKey}`} className="topbar-title mt-0.5 truncate text-[20px] font-semibold leading-tight text-[#14171f]">{title}</h1>
              {subtitle && <p className="mt-0.5 text-[13px] text-[#667085]">{subtitle}</p>}
            </div>
            <div className="admin-top-actions flex shrink-0 items-center gap-2">
              <div className="hidden items-center gap-2 rounded-full border border-[#e7e9ee] bg-white px-3.5 py-2 text-[13px] font-medium text-[#2b3140] sm:flex">
                <span className="api-dot h-2 w-2 rounded-full bg-emerald-500" />
                API Connected
              </div>
              <button
                type="button"
                onClick={openDrawer}
                aria-expanded={sidebarOpen}
                aria-controls="mobile-admin-drawer"
                aria-label="সব সেবা খুলুন"
                className="ui-btn rounded-[13px] border border-[#e7e9ee] bg-white px-3.5 py-2 text-sm font-medium text-[#2b3140] md:hidden"
              >
                <svg className="mobile-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10" /></svg><span className="sr-only">মেনু</span>
              </button>
              <Button variant="ghost" onClick={onLogout} className="admin-logout-button">
                Logout
              </Button>
            </div>
          </div>
        </header>

        <div ref={contentRef} className={`admin-content scrollbar-hidden flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 md:px-7 ${tourOnly ? "pb-24 md:pb-5" : ""}`}>
          <div key={activeKey} className="page-enter">
            <Suspense fallback={<PageLoader />}>{children}</Suspense>
          </div>
          {!tourOnly && <footer className="mt-10 border-t border-[#e7e9ee] py-5 text-xs text-[#98a2b3]">
            © 2026 Bholabashi Admin Panel. Built for daily operations, moderation and service control.
          </footer>}
        </div>
        {tourOnly && <nav aria-label="ট্যুর কন্ট্রোল" className="mobile-admin-nav md:hidden">
          {[["dashboard", "ড্যাশবোর্ড", "⌂"], ["tours", "ট্যুর", "✈"], ...(modules.some((item) => item.slug === "chat-tour") ? [["chat-tour", "চ্যাট", "☏"]] : []), ["profile", "প্রোফাইল", "◯"]].map(([slug, label, icon]) => <button key={slug} type="button" onClick={() => onSelectModule?.({ slug })} className={activeKey === slug ? "is-active" : ""} aria-current={activeKey === slug ? "page" : undefined}><span className="text-xl leading-6" aria-hidden="true">{icon}</span><span>{label}</span></button>)}
        </nav>}
        {!tourOnly && activeKey !== "education" && <MobileAdminNav modules={modules} activeKey={activeKey} onSelect={onSelectModule} onMenu={openDrawer} />}
      </main>
    </div>
  );
}
