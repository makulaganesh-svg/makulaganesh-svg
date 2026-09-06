import { NavLink, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/", key: "nav.home", icon: "🏠" },
  { to: "/map", key: "nav.map", icon: "🗺️" },
  { to: "/safety", key: "nav.safety", icon: "🛡️" },
  { to: "/assistant", key: "nav.assistant", icon: "💬" },
  { to: "/settings", key: "nav.settings", icon: "⚙️" },
];

export function Layout() {
  const { t } = useTranslation();
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)", color: "var(--text)" }}>
      <header
        className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 border-b"
        style={{ background: "var(--navy)", borderColor: "var(--border)" }}
      >
        <NavLink to="/" className="flex items-center gap-2 text-white no-underline">
          <span className="text-2xl">⛈️</span>
          <div>
            <div className="font-bold leading-tight">{t("appName")}</div>
            <div className="text-xs opacity-75 leading-tight">{t("tagline")}</div>
          </div>
        </NavLink>
        <nav className="hidden sm:flex items-center gap-4 text-sm">
          <NavLink to="/farmer" className="text-white/80 hover:text-white no-underline">
            {t("nav.farmer")}
          </NavLink>
          <NavLink to="/family" className="text-white/80 hover:text-white no-underline">
            {t("nav.family")}
          </NavLink>
          <NavLink to="/emergency" className="text-white/80 hover:text-white no-underline">
            {t("nav.emergency")}
          </NavLink>
          {user?.role === "admin" && (
            <NavLink to="/admin" className="text-white/80 hover:text-white no-underline">
              {t("nav.admin")}
            </NavLink>
          )}
        </nav>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto p-4 pb-24 sm:pb-6">
        <Outlet />
      </main>

      <nav
        className="sm:hidden fixed bottom-0 left-0 right-0 z-20 flex justify-around border-t py-1"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              `flex flex-col items-center text-[11px] px-2 py-1.5 no-underline ${
                isActive ? "font-bold" : "opacity-70"
              }`
            }
            style={({ isActive }) => ({ color: isActive ? "var(--accent)" : "var(--text)" })}
          >
            <span className="text-lg">{item.icon}</span>
            {t(item.key)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
