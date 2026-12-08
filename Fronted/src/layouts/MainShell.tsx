import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  ChevronDown,
  DollarSign,
  FilePlus2,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Moon,
  PanelLeft,
  PanelTop,
  ShieldCheck,
  Sparkles,
  Sun,
  Tags,
  UserPlus,
  Users,
} from "lucide-react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  group: string;
  permission?: string;
}
const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", path: "/", icon: <LayoutDashboard size={16} />, group: "Overview", permission: "dashboard-view" },
  { label: "Lead List", path: "/leads", icon: <ListChecks size={16} />, group: "Leads", permission: "lead-list" },
  { label: "Direct Entry", path: "/leads/direct-entry", icon: <FilePlus2 size={16} />, group: "Leads", permission: "lead-create" },
  { label: "Report Filter", path: "/reports/filter", icon: <BarChart3 size={16} />, group: "Intelligence", permission: "report-view" },
  { label: "Due Payments", path: "/reports/due-payments", icon: <DollarSign size={16} />, group: "Intelligence", permission: "report-view" },
  { label: "Sales Agents", path: "/sales-agents", icon: <Users size={16} />, group: "Team & RBAC", permission: "user-list" },
  { label: "Add Agent", path: "/sales-agents/add", icon: <UserPlus size={16} />, group: "Team & RBAC", permission: "user-create" },
  { label: "Roles", path: "/settings/roles", icon: <ShieldCheck size={16} />, group: "Team & RBAC", permission: "role-list" },
  { label: "Audit Logs", path: "/audit-logs", icon: <Activity size={16} />, group: "Team & RBAC", permission: "audit-list" },
  { label: "Permissions", path: "/settings/permissions", icon: <KeyRound size={16} />, group: "Masters", permission: "permission-list" },
  { label: "Tags", path: "/settings/tags", icon: <Tags size={16} />, group: "Masters", permission: "tag-list" },
  { label: "Categories", path: "/settings/categories", icon: <FolderKanban size={16} />, group: "Masters", permission: "category-list" },
  { label: "Business Categories", path: "/settings/business-categories", icon: <FolderKanban size={16} />, group: "Masters", permission: "business-category-list" },
];

export const MainShell: React.FC = () => {
  const { isDark, toggleTheme, navLayout, toggleNavLayout } = useTheme();
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Filter navigation items directly using AuthContext's hasPermission
  const visibleNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => !item.permission || hasPermission(item.permission)),
    [user, hasPermission]
  );

  // Exact pathname matcher so /leads and /leads/direct-entry never collide
  const isRouteActive = (targetPath: string) => {
    const current = location.pathname.replace(/\/+$/, "") || "/";
    const target = targetPath.replace(/\/+$/, "") || "/";
    return current === target;
  };

  const groupedNav = useMemo(() => {
    return visibleNavItems.reduce<Record<string, NavItem[]>>((acc, item) => {
      acc[item.group] = acc[item.group] || [];
      acc[item.group].push(item);
      return acc;
    }, {});
  }, [visibleNavItems]);

  // Split items for Top Bar layout (Primary vs Masters & RBAC dropdown)
  const primaryTopNav = useMemo(
    () => visibleNavItems.filter((i) => !["Masters", "Team & RBAC"].includes(i.group) || i.path.startsWith("/sales-agents")),
    [visibleNavItems]
  );
  const dropdownTopNav = useMemo(
    () => visibleNavItems.filter((i) => i.path.startsWith("/settings") || i.path === "/audit-logs"),
    [visibleNavItems]
  );

  const BrandBadge = () => (
    <div
      onClick={() => navigate("/")}
      className="flex items-center gap-2.5 cursor-pointer select-none shrink-0"
    >
      <div className="w-9 h-9 rounded-2xl bg-[#111827] dark:bg-[#10B981] flex items-center justify-center text-[#34D399] dark:text-white font-heading font-extrabold text-sm shadow-sm">
        <Sparkles size={17} />
      </div>
      <div className="leading-tight">
        <div className="font-heading font-extrabold text-[15px] tracking-tight text-[var(--text-primary)]">
          <span className="text-[#10B981]">JSA</span>
        </div>
        <div className="text-[10.5px] font-medium text-[var(--text-muted)]">
          AI Revenue & Lead OS
        </div>
      </div>
    </div>
  );

  const UtilityControls = () => (
    <div className="flex items-center gap-2 shrink-0">
      <div className="inline-flex items-center rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] p-0.5 text-xs">
        <button
          type="button"
          onClick={() => navLayout !== "sidebar" && toggleNavLayout()}
          title="Left Sidebar Layout"
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold leading-none whitespace-nowrap transition-all cursor-pointer ${navLayout === "sidebar"
            ? "bg-[#10B981] text-white shadow-xs"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
        >
          <PanelLeft size={13} />
          <span className="hidden sm:inline">Sidebar</span>
        </button>
        <button
          type="button"
          onClick={() => navLayout !== "topbar" && toggleNavLayout()}
          title="Top Horizontal Bar Layout"
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold leading-none whitespace-nowrap transition-all cursor-pointer ${navLayout === "topbar"
            ? "bg-[#10B981] text-white shadow-xs"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
        >
          <PanelTop size={13} />
          <span className="hidden sm:inline">Top Bar</span>
        </button>
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? "Switch to Light Mode" : "Switch to Charcoal Dark Mode"}
        className="w-9 h-9 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer transition-colors shrink-0"
      >
        {isDark ? <Sun size={15} className="text-[#34D399]" /> : <Moon size={15} />}
      </button>

      <div className="flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] pl-1.5 pr-3 py-1 shrink-0">
        <div className="w-7 h-7 rounded-full bg-[#10B981] text-white font-bold text-xs flex items-center justify-center shrink-0">
          {(user?.fullName || "H").charAt(0).toUpperCase()}
        </div>
        <div className="hidden md:block leading-none">
          <div className="text-xs font-bold text-[var(--text-primary)] whitespace-nowrap">
            {user?.fullName || "HEMANT"}
          </div>
          <div className="text-[10px] text-[var(--text-muted)] mt-0.5 whitespace-nowrap">
            {user?.role?.name || "Super Admin"}
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate("/login", { replace: true });
          }}
          title="Sign Out"
          className="ml-1 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
        >
          <LogOut size={14} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex">
      {/* FLOATING SIDEBAR MODE */}
      {navLayout === "sidebar" && (
        <aside className="hidden lg:flex flex-col w-64 shrink-0 p-3.5 sticky top-0 h-screen">
          <div className="flex-1 flex flex-col rounded-[24px] border border-[var(--border-color)] bg-[var(--bg-card)] p-4 overflow-y-auto shadow-[0_4px_24px_-4px_rgba(17,24,39,0.04)]">
            <div className="pb-4 mb-4 border-b border-[var(--border-color)]">
              <BrandBadge />
            </div>

            <nav className="flex-1 flex flex-col gap-5">
              {Object.entries(groupedNav).map(([group, items]) => (
                <div key={group}>
                  <div className="px-3 mb-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    {group}
                  </div>
                  <div className="flex flex-col gap-1">
                    {items.map((item) => {
                      const active = isRouteActive(item.path);
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          className={`relative flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] leading-none transition-all ${active
                            ? "bg-[#10B981] text-white font-semibold shadow-[0_4px_12px_-2px_rgba(16,185,129,0.45)]"
                            : "text-[var(--text-secondary)] font-medium hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                            }`}
                        >
                          <span className="inline-flex items-center gap-2.5">
                            {item.icon}
                            <span>{item.label}</span>
                          </span>
                          {active && (
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            <div className="mt-4 pt-3 border-t border-[var(--border-color)] rounded-2xl bg-[var(--bg-subtle)]/80 p-3">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-[#059669] dark:text-[#34D399]">AI Sync Engine</span>
                <span className="inline-flex items-center gap-1.5 text-[#10B981]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-ping" />
                  Live
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-1 m-0">
                99.8% records reconciled automatically
              </p>
            </div>
          </div>
        </aside>
      )}

      {/* MAIN WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 px-4 lg:px-7 pt-3.5">
          <div className="rounded-[20px] border border-[var(--border-color)] bg-[var(--bg-card)]/90 backdrop-blur-md px-4 lg:px-5 py-2.5 flex items-center justify-between gap-4 shadow-[0_4px_20px_-4px_rgba(17,24,39,0.04)]">
            {navLayout === "sidebar" ? (
              <div className="flex items-center gap-3">
                <div className="lg:hidden">
                  <BrandBadge />
                </div>
                <span className="hidden lg:inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                  <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                  Real-Time Account & Lead Anomaly Detection Active
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-5 flex-1 min-w-0">
                <BrandBadge />
                <nav className="hidden xl:flex items-center gap-1">
                  {primaryTopNav.map((item) => {
                    const active = isRouteActive(item.path);
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs leading-none font-semibold whitespace-nowrap transition-all ${active
                          ? "bg-[#10B981] text-white shadow-xs"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                          }`}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}

                  {dropdownTopNav.length > 0 && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setSettingsOpen((o) => !o)}
                        className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-xs leading-none font-semibold whitespace-nowrap cursor-pointer ${location.pathname.startsWith("/settings") ||
                          location.pathname.startsWith("/audit-logs")
                          ? "bg-[#10B981] text-white"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                          }`}
                      >
                        <span>Masters & RBAC</span>
                        <ChevronDown size={13} />
                      </button>
                      {settingsOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          onMouseLeave={() => setSettingsOpen(false)}
                          className="absolute left-0 mt-2 w-52 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2 shadow-xl z-40"
                        >
                          {dropdownTopNav.map((sub) => {
                            const active = isRouteActive(sub.path);
                            return (
                              <Link
                                key={sub.path}
                                to={sub.path}
                                onClick={() => setSettingsOpen(false)}
                                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium ${active
                                  ? "bg-[#10B981] text-white font-bold"
                                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                                  }`}
                              >
                                {sub.icon}
                                <span>{sub.label}</span>
                              </Link>
                            );
                          })}
                        </motion.div>
                      )}
                    </div>
                  )}
                </nav>
              </div>
            )}

            <UtilityControls />
          </div>
        </header>

        <main className="flex-1 px-4 lg:px-7 py-6 max-w-[1640px] w-full mx-auto">
          <Outlet />
        </main>

        <footer className="px-7 py-4 text-center text-[11.5px] text-[var(--text-muted)]">
          © {new Date().getFullYear()} JSA CRM • Powered by Openlogic Systems
        </footer>
      </div>
    </div>
  );
};