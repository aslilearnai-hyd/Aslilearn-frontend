import {
  ChevronDown,
  LogOut,
  Menu,
  School,
  Search,
  Sparkles,
} from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

import { ContactSupportLink } from "@/components/ContactSupportLink";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { type NavItem, resolveActiveNavId } from "@/lib/app-nav";
import { cn } from "@/lib/utils";

/* ──────────────────────────────── types ─────────────────────────────── */

type AppShellProps = {
  nav: NavItem[];
  user: { name: string; role: string; avatarUrl?: string };
  orgName: string;
  orgSubtitle?: string;
  orgLogoUrl?: string;
  homeHref?: string;
  /** @deprecated Ask Vidya promo card removed from sidebar */
  showUpgrade?: boolean;
  onUpgrade?: () => void;
  onLogout?: () => void;
  onSearch?: (q: string) => void;
  children: ReactNode;
};

const NAV_ACCENTS = [
  {
    active: "from-orange-500 via-amber-400 to-yellow-300",
    glow: "shadow-[0_8px_28px_-6px_rgba(249,115,22,0.75)]",
    icon: "bg-white/30 text-white",
    idle: "group-hover:text-orange-600 group-hover:ring-orange-200",
  },
  {
    active: "from-sky-500 via-cyan-400 to-teal-300",
    glow: "shadow-[0_8px_28px_-6px_rgba(14,165,233,0.7)]",
    icon: "bg-white/30 text-white",
    idle: "group-hover:text-sky-600 group-hover:ring-sky-200",
  },
  {
    active: "from-violet-500 via-purple-400 to-fuchsia-300",
    glow: "shadow-[0_8px_28px_-6px_rgba(139,92,246,0.7)]",
    icon: "bg-white/30 text-white",
    idle: "group-hover:text-violet-600 group-hover:ring-violet-200",
  },
  {
    active: "from-rose-500 via-pink-400 to-orange-300",
    glow: "shadow-[0_8px_28px_-6px_rgba(244,63,94,0.65)]",
    icon: "bg-white/30 text-white",
    idle: "group-hover:text-rose-600 group-hover:ring-rose-200",
  },
  {
    active: "from-emerald-500 via-green-400 to-lime-300",
    glow: "shadow-[0_8px_28px_-6px_rgba(16,185,129,0.65)]",
    icon: "bg-white/30 text-white",
    idle: "group-hover:text-emerald-600 group-hover:ring-emerald-200",
  },
  {
    active: "from-indigo-500 via-blue-400 to-cyan-300",
    glow: "shadow-[0_8px_28px_-6px_rgba(99,102,241,0.65)]",
    icon: "bg-white/30 text-white",
    idle: "group-hover:text-indigo-600 group-hover:ring-indigo-200",
  },
  {
    active: "from-teal-500 via-emerald-400 to-sky-300",
    glow: "shadow-[0_8px_28px_-6px_rgba(20,184,166,0.65)]",
    icon: "bg-white/30 text-white",
    idle: "group-hover:text-teal-600 group-hover:ring-teal-200",
  },
  {
    active: "from-fuchsia-500 via-pink-500 to-violet-400",
    glow: "shadow-[0_8px_28px_-6px_rgba(217,70,239,0.7)]",
    icon: "bg-white/30 text-white",
    idle: "group-hover:text-fuchsia-600 group-hover:ring-fuchsia-200",
  },
] as const;

function SidebarAtmosphere() {
  return (
    <div
      className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(56,189,248,0.14),transparent_58%),radial-gradient(ellipse_at_bottom_right,rgba(251,146,60,0.12),transparent_52%)]"
      aria-hidden="true"
    />
  );
}

/* ──────────────────────────────── nav row ───────────────────────────── */

function NavRow({
  item,
  active,
  accentIndex,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  accentIndex: number;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const accent = NAV_ACCENTS[accentIndex % NAV_ACCENTS.length];
  const reduceMotion = useReducedMotion();
  const [location, setLocation] = useLocation();

  const handleClick = (e: MouseEvent) => {
    const href = item.href || '';
    const isTeacherDashTab = href.startsWith('/teacher/dashboard?');
    const isAdminDashTab = href.startsWith('/admin/dashboard?');
    const onTeacherDash = location.startsWith('/teacher/dashboard');
    const onAdminDash = location.startsWith('/admin/dashboard');
    // Same-page tab switches should replace history so Back returns to the prior real page
    // (e.g. Learning Paths), not Overview → Classes → Students → …
    if ((isTeacherDashTab && onTeacherDash) || (isAdminDashTab && onAdminDash)) {
      e.preventDefault();
      setLocation(href, { replace: true });
      onNavigate?.();
      return;
    }
    onNavigate?.();
  };

  return (
    <motion.div
      whileHover={reduceMotion ? undefined : { x: 5, scale: 1.02 }}
      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 480, damping: 24 }}
    >
      <Link
        href={item.href}
        onClick={handleClick}
        className={cn(
          "group relative flex items-center gap-2.5 overflow-hidden rounded-2xl px-3 py-2.5 text-sm font-bold transition-all duration-300",
          active
            ? cn("bg-gradient-to-r text-white", accent.active, accent.glow)
            : "text-slate-600 hover:bg-white/85 hover:text-slate-900 hover:shadow-md hover:shadow-sky-100/80",
        )}
      >
        {active ? (
          <>
            <motion.span
              layoutId={reduceMotion ? undefined : "app-shell-nav-glow"}
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_50%,rgba(255,255,255,0.35),transparent_58%)]"
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
            />
          </>
        ) : (
          <span className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-hover:bg-gradient-to-r group-hover:from-white/60 group-hover:to-sky-50/40" />
        )}

        <motion.span
          className={cn(
            "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 transition-all duration-300",
            active
              ? accent.icon
              : cn("bg-white/80 text-slate-500 ring-sky-100/90 group-hover:scale-110", accent.idle),
          )}
          animate={reduceMotion || !active ? {} : { rotate: [0, -6, 6, 0] }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : active
                ? { duration: 0.5, ease: "easeOut" }
                : { type: "spring", stiffness: 400, damping: 18 }
          }
          whileHover={reduceMotion || active ? undefined : { rotate: -10, scale: 1.12 }}
        >
          <Icon className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
        </motion.span>

        <span className="relative min-w-0 flex-1 whitespace-normal break-words leading-snug">
          {item.label}
        </span>

        {active ? (
          <motion.span
            initial={reduceMotion ? false : { scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            className="relative flex h-5 w-5 shrink-0 items-center justify-center"
          >
            <Sparkles className="h-3.5 w-3.5 text-white/90" aria-hidden="true" />
          </motion.span>
        ) : null}

        {item.badge ? (
          <span
            className={cn(
              "relative rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
              active ? "bg-white/25 text-white" : "bg-orange-100 text-orange-700",
            )}
          >
            {item.badge}
          </span>
        ) : null}
      </Link>
    </motion.div>
  );
}

function SidebarBody({
  nav,
  activeId,
  homeHref = "/",
  onNavigate,
}: {
  nav: NavItem[];
  activeId: string;
  orgName: string;
  orgSubtitle?: string;
  orgLogoUrl?: string;
  homeHref?: string;
  showUpgrade?: boolean;
  onUpgrade?: () => void;
  onNavigate?: () => void;
}) {
  const [, setLocation] = useLocation();
  const reduceMotion = useReducedMotion();

  const goHome = () => {
    onNavigate?.();
    // Always navigate — including when already on dashboard with another ?tab=
    setLocation(homeHref);
  };

  return (
    <div className="app-shell-sidebar-crazy relative flex h-full flex-col overflow-hidden border-r border-white/60 text-slate-800 shadow-[6px_0_32px_-10px_rgba(99,102,241,0.25)]">
      <SidebarAtmosphere />

      {/* Product brand */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduceMotion ? { duration: 0 } : { duration: 0.45, type: "spring", stiffness: 260, damping: 22 }}
        className="relative z-10"
      >
        <Link
          href={homeHref}
          onClick={(e) => {
            e.preventDefault();
            goHome();
          }}
          className="sidebar-brand-card mx-3 mt-3 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-sm transition-colors hover:border-sky-200 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/50"
          aria-label="Go to overview"
          title="Overview"
        >
          <div className="relative shrink-0">
            <img
              src="/logo-transparent.png"
              alt=""
              className="relative h-10 w-10 rounded-xl bg-white object-contain p-0.5 ring-2 ring-sky-100"
            />
          </div>
          <div className="min-w-0">
            <p className="font-display text-base font-extrabold leading-tight tracking-tight">
              <span className="sidebar-brand-gradient bg-clip-text text-transparent">AsliLearn</span>{" "}
              <span className="text-orange-500">AI</span>
            </p>
            <p className="truncate text-[11px] font-semibold text-sky-700/90">Your learning library ✨</p>
          </div>
        </Link>
      </motion.div>

      <div className="relative z-10 mx-5 mt-5 mb-2 flex items-center gap-2">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent via-fuchsia-400/50 to-transparent" />
        <span className="text-[10px] font-black uppercase tracking-[0.22em] text-sky-700">Menu</span>
        <span className="h-px flex-1 bg-gradient-to-r from-transparent via-sky-400/50 to-transparent" />
      </div>

      {/* Nav */}
      <nav
        aria-label="Main"
        className="app-shell-sidebar-nav relative z-10 flex-1 space-y-1.5 overflow-y-auto px-3 pb-4"
      >
        {nav.map((item, index) => (
          <motion.div
            key={item.id}
            initial={reduceMotion ? false : { opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={reduceMotion ? { duration: 0 } : { delay: 0.04 * index, duration: 0.4, ease: "easeOut" }}
          >
            <NavRow
              item={item}
              active={item.id === activeId}
              accentIndex={index}
              onNavigate={onNavigate}
            />
          </motion.div>
        ))}
      </nav>

      <div className="relative z-10 border-t border-slate-200 bg-white px-3 py-3">
        <ContactSupportLink className="sidebar-support-btn w-full justify-center rounded-xl border-sky-100/80 bg-white/95 text-slate-700 shadow-sm hover:bg-gradient-to-r hover:from-sky-50 hover:to-orange-50 hover:text-slate-900" />
        <p className="mt-2.5 text-center text-[9px] font-medium leading-tight tracking-wide text-slate-400">
          © {new Date().getFullYear()} AsliLearn AI
        </p>
      </div>
    </div>
  );
}

/* ──────────────────────────────── shell ─────────────────────────────── */

export function AppShell({
  nav,
  user,
  orgName,
  orgSubtitle,
  orgLogoUrl,
  homeHref = "/",
  showUpgrade: _showUpgrade = false,
  onUpgrade: _onUpgrade,
  onLogout,
  onSearch,
  children,
}: AppShellProps) {
  const [location, setLocation] = useLocation();
  const search = useSearch();
  const activeId = resolveActiveNavId(location, search.startsWith("?") ? search : `?${search}`, nav);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLogoFailed(false);
  }, [orgLogoUrl]);

  // Drop any leftover collapse preference from older builds.
  useEffect(() => {
    try {
      window.localStorage.removeItem("asli:shell:collapsed");
    } catch {
      /* ignore */
    }
  }, []);

  // ⌘K / Ctrl+K focuses search when present
  useEffect(() => {
    if (!onSearch) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSearch]);

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  // Lock document scroll while the shell is mounted so the topbar (and Log out)
  // cannot scroll away with long admin/teacher/student pages.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-10 flex overflow-hidden bg-shell-backdrop"
      style={{ ["--rail" as string]: "16rem" }}
    >
      {/* Desktop rail — always expanded; mobile uses the single hamburger below */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[var(--rail)] overflow-hidden lg:block">
        <SidebarBody
          nav={nav}
          activeId={activeId}
          orgName={orgName}
          orgSubtitle={orgSubtitle}
          orgLogoUrl={orgLogoUrl}
          homeHref={homeHref}
        />
      </aside>

      {/* Mobile drawer — one open-menu control only */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[min(18rem,88vw)] border-none bg-white p-0">
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <SidebarBody
            nav={nav}
            activeId={activeId}
            orgName={orgName}
            orgSubtitle={orgSubtitle}
            orgLogoUrl={orgLogoUrl}
            homeHref={homeHref}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Content window — header pinned; only <main> scrolls */}
      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-shell-surface lg:ml-[var(--rail)]">
        <header className="relative z-20 flex shrink-0 items-center gap-3 border-b border-border bg-shell-topbar px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-xl border border-border p-2 text-ink-soft transition-colors hover:bg-muted lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          {/* School identity — left of the topbar */}
          <Link
            href={homeHref}
            onClick={(e) => {
              e.preventDefault();
              setLocation(homeHref);
            }}
            className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden pr-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Go to overview"
          >
            <span className="relative isolate z-0 flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-indigo-blue-50 sm:h-11 sm:w-11">
              {orgLogoUrl && !logoFailed ? (
                <img
                  src={orgLogoUrl}
                  alt={`${orgName} logo`}
                  onError={() => setLogoFailed(true)}
                  className="absolute inset-0 h-full w-full object-contain p-0.5"
                />
              ) : (
                <School className="h-5 w-5 text-primary" aria-hidden="true" />
              )}
            </span>
            <div className="relative z-10 min-w-0 flex-1 overflow-hidden">
              <p className="truncate font-display text-base font-bold leading-tight text-ink sm:text-lg">
                {orgName}
              </p>
              {orgSubtitle && (
                <p className="truncate text-xs text-muted-foreground sm:text-sm">{orgSubtitle}</p>
              )}
            </div>
          </Link>

          {onSearch ? (
            <div className="relative ml-4 hidden min-w-0 max-w-md flex-1 xl:block">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <label htmlFor="shell-search" className="sr-only">
                Search
              </label>
              <input
                id="shell-search"
                ref={searchRef}
                type="search"
                placeholder="Search anything..."
                onChange={(e) => onSearch(e.target.value)}
                className="w-full rounded-xl border border-border bg-card py-2 pl-9 pr-14 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
              <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-md border border-border bg-muted px-1.5 py-0.5 text-mini font-medium text-muted-foreground sm:block">
                ⌘K
              </kbd>
            </div>
          ) : null}

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Account menu for ${user.name}`}
                  className="flex items-center gap-2 rounded-xl p-1 pr-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                      {initials}
                    </span>
                  )}
                  <span className="hidden text-left leading-tight sm:block">
                    <span className="block text-sm font-semibold text-foreground">{user.name}</span>
                    <span className="block text-xs text-muted-foreground">{user.role}</span>
                  </span>
                  <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[9.5rem]">
                <DropdownMenuItem onSelect={() => onLogout?.()}>
                  <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main
          data-dashboard-main-scroll=""
          className="dashboard-main-scroll min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain scroll-pt-4"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export default AppShell;
