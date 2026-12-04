"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Mic,
  PlusCircle,
  Settings,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: React.ReactNode;
  pageTitle?: string;
  headerActions?: React.ReactNode;
}

const PRIMARY_NAV = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "New Meeting", href: "/meetings/new", icon: PlusCircle },
  { label: "My Meetings", href: "/meetings", icon: FileText },
  { label: "Shared Notes", href: "/share", icon: Share2 },
];

const SECONDARY_NAV = [
  { label: "Settings", href: "/settings", icon: Settings },
  { label: "Help and Support", href: "/help", icon: HelpCircle },
];

function SidebarNavGroup({
  items,
  collapsed,
  onNavigate,
}: {
  items: typeof PRIMARY_NAV;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  const pathname = usePathname();

  const isRouteActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/meetings/new") return pathname === "/meetings/new";
    if (href === "/meetings") {
      return pathname === "/meetings" || pathname.startsWith("/notes");
    }
    if (href === "/share") return pathname.startsWith("/share");
    return pathname.startsWith(href);
  };

  return (
    <div className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon;
        const active = isRouteActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-150",
              collapsed && "justify-center px-2",
              active
                ? "text-[#7966E8]"
                : "text-[#68758A] hover:bg-[#F8F7FF] hover:text-[#26334A]"
            )}
          >
            {active && (
              <motion.span
                layoutId="evocs-nav-active"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl border border-[#C9BEFF]/60 bg-[#F0EDFF]"
              />
            )}
            <Icon
              className={cn(
                "relative z-10 h-4.5 w-4.5 shrink-0 transition-colors",
                active
                  ? "text-[#7966E8]"
                  : "text-[#8E7BF0]/70 group-hover:text-[#7966E8]"
              )}
            />
            {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
          </Link>
        );
      })}
    </div>
  );
}

export function AppShell({ children, pageTitle, headerActions }: AppShellProps) {
  const { settings } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const initials = settings.fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const renderSidebarContent = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col justify-between bg-white px-3.5 py-5">
      <div>
        {/* Brand Row */}
        <div
          className={cn(
            "flex items-center pb-5",
            isCollapsed ? "justify-center" : "justify-between px-1"
          )}
        >
          <Logo href="/" size="md" showBadge={!isCollapsed} collapsed={isCollapsed} />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-xl p-1.5 text-[#68758A] hover:bg-[#F0EDFF] hover:text-[#7966E8] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="hidden rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] p-1.5 text-[#68758A] transition-colors hover:border-[#C9BEFF] hover:text-[#7966E8] lg:inline-flex"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Start Recording CTA */}
        <Link
          href="/meetings/new"
          onClick={() => setMobileOpen(false)}
          title={isCollapsed ? "Start Recording" : undefined}
          className={cn(
            "group mb-5 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7966E8] to-[#8E7BF0] py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(121,102,232,0.32)] transition-all hover:shadow-[0_10px_26px_rgba(121,102,232,0.42)] hover:brightness-105 active:scale-[0.98]",
            isCollapsed ? "px-2" : "w-full px-4"
          )}
        >
          <Mic className="h-4 w-4 shrink-0 transition-transform group-hover:scale-110" />
          {!isCollapsed && <span>Start Recording</span>}
        </Link>

        <Suspense
          fallback={<div className="h-44 animate-pulse rounded-xl bg-[#F8F7FF]" />}
        >
          <nav aria-label="Sidebar Navigation" className="space-y-4">
            <SidebarNavGroup
              items={PRIMARY_NAV}
              collapsed={isCollapsed}
              onNavigate={() => setMobileOpen(false)}
            />

            <div className="my-3 border-t border-[#EAE8F4]" />

            <SidebarNavGroup
              items={SECONDARY_NAV}
              collapsed={isCollapsed}
              onNavigate={() => setMobileOpen(false)}
            />
          </nav>
        </Suspense>
      </div>

      {/* Bottom Workspace & User */}
      <div className="space-y-3 pt-4">
        {!isCollapsed && (
          <div className="rounded-2xl border border-[#C9BEFF]/60 bg-gradient-to-br from-[#F0EDFF] via-[#F8F7FF] to-[#DCEBFF]/65 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#7966E8]">
              <Sparkles className="h-3.5 w-3.5" />
              AI Demo Workspace
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#68758A]">
              Simulated live transcription &amp; smart notes ready for demo.
            </p>
          </div>
        )}

        <Link
          href="/settings"
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-3 rounded-2xl border border-[#EAE8F4] bg-[#F8F7FF]/80 p-2.5 transition-all hover:border-[#C9BEFF] hover:bg-[#F0EDFF]/50",
            isCollapsed && "justify-center p-2"
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7966E8] to-[#397BC4] text-xs font-bold text-white shadow-xs">
            {initials || "AM"}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-[#26334A]">
                {settings.fullName}
              </p>
              <p className="truncate text-[11px] text-[#68758A]">
                {settings.workspaceName}
              </p>
            </div>
          )}
        </Link>
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        "flex min-h-screen flex-1 text-[#26334A]",
        settings.appearance === "crisp-white" ? "bg-white" : "evocs-canvas"
      )}
    >
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-[#EAE8F4] bg-white transition-all duration-200 lg:block",
          collapsed ? "w-20" : "w-66"
        )}
      >
        <div className="sticky top-0 h-screen">
          {renderSidebarContent(collapsed)}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#26334A]/35 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 border-r border-[#EAE8F4] bg-white shadow-2xl">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#EAE8F4] bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-[#EAE8F4] bg-[#F8F7FF] p-1.5 text-[#26334A] hover:border-[#C9BEFF] hover:text-[#7966E8]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold text-[#26334A]">
              {pageTitle || "Evocs"}
            </span>
          </div>
          {headerActions}
        </header>

        <motion.main
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
