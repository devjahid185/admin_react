import LogoMark from "../components/LogoMark.jsx";

const POINTS = [
  ["Moderation", "ইউজার, রিভিউ ও রিপোর্ট এক জায়গায়"],
  ["Content", "ব্যানার, নিউজ ও নোটিফিকেশন"],
  ["Services", "সব সার্ভিসের অর্ডার ও সেটিংস"],
];

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="admin-auth-shell min-h-screen bg-[#f6f7f9] p-4 text-[#14171f] md:p-8">
      <div className="auth-frame mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl overflow-hidden rounded-[26px] border border-[#e7e9ee] bg-white md:min-h-[calc(100vh-4rem)] md:grid-cols-[1.05fr,0.95fr]">
        <section className="auth-hero relative hidden flex-col justify-between overflow-hidden bg-[#ee0012] p-10 text-white md:flex">
          <span className="auth-orb auth-orb-a" aria-hidden="true" />
          <span className="auth-orb auth-orb-b" aria-hidden="true" />
          <span className="auth-orb auth-orb-c" aria-hidden="true" />
          <div className="relative">
            <div className="auth-rise flex items-center gap-3">
              <LogoMark />
              <div>
                <p className="text-lg font-semibold leading-tight">Bholabashi</p>
                <p className="text-sm text-white/75">Secure Admin Console</p>
              </div>
            </div>
            <div className="mt-16 max-w-lg">
              <h1 className="auth-rise text-[40px] font-semibold leading-[1.15]" style={{ "--d": "90ms" }}>
                Clean control room for every Bholabashi service.
              </h1>
              <p className="auth-rise mt-4 text-[15px] leading-7 text-white/80" style={{ "--d": "170ms" }}>
                Manage users, listings, reviews, notifications, updates, SMS, email and service data from one focused console.
              </p>
            </div>
          </div>

          <div className="relative grid grid-cols-3 gap-3">
            {POINTS.map(([name, note], i) => (
              <div key={name} className="auth-rise rounded-[18px] border border-white/25 bg-white/10 p-4" style={{ "--d": `${260 + i * 80}ms` }}>
                <p className="text-sm font-semibold">{name}</p>
                <p className="mt-1 text-xs leading-5 text-white/75">{note}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10 md:px-10">
          <div className="w-full max-w-md">
            <div className="auth-rise mb-8 flex items-center gap-3 md:hidden">
              <LogoMark />
              <div>
                <img src="/logo_bholavashi_landscape.png" alt="Bholabashi" className="h-8 object-contain" />
                <p className="text-sm text-[#667085]">Secure Admin Console</p>
              </div>
            </div>
            <div className="admin-auth-card auth-rise rounded-[22px] border border-[#e7e9ee] bg-white p-6 md:p-7" style={{ "--d": "60ms" }}>
              <p className="text-[12.5px] font-medium text-[#ee0012]">Admin Panel</p>
              <h2 className="mt-2 text-2xl font-semibold text-[#14171f]">{title}</h2>
              <p className="mt-1 text-sm text-[#667085]">{subtitle}</p>
              <div className="mt-7">{children}</div>
            </div>
            <p className="mt-5 text-center text-xs text-[#98a2b3]">
              © 2026 Bholabashi. Restricted access for authorized admins only.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
