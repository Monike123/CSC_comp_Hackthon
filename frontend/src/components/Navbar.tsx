"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, History, LayoutDashboard, ClipboardList, Settings, User, LogOut } from "lucide-react";
import { clearStoredSession, getActiveIdentity, ActiveIdentity } from "@/lib/supabase";

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [identity, setIdentity] = useState<ActiveIdentity | null>(null);

  useEffect(() => {
    getActiveIdentity().then(setIdentity);
  }, [pathname]);

  const handleSignOut = () => {
    clearStoredSession();
    setIdentity({ userId: "anonymous-user", label: "Guest Patient", isDemo: true, profile: null });
    router.push("/auth");
  };

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/plans", label: "Session plan", icon: ClipboardList },
    { href: "/coach", label: "Live coach", icon: Activity },
    { href: "/progress", label: "History", icon: History },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--border-hairline)] bg-[oklch(0.145_0.014_238_/_0.92)] backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 shrink-0 min-h-[44px]">
          <div className="w-9 h-9 rounded-lg bg-[var(--accent-primary-dim)] border border-[oklch(0.74_0.16_165_/_0.35)] flex items-center justify-center text-[var(--accent-primary)]">
            <Activity className="w-5 h-5" />
          </div>
          <span className="font-display text-base font-bold text-[var(--text-primary)]">
            RehabCoach.AI
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-1.5 overflow-x-auto order-3 sm:order-2 w-full sm:w-auto pb-1 sm:pb-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2 px-3 min-h-[44px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap border ${
                  active
                    ? "bg-[var(--accent-primary-dim)] text-[var(--accent-primary)] border-[oklch(0.74_0.16_165_/_0.45)]"
                    : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-white border-[var(--border-hairline)]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0 order-2 sm:order-3">
          {identity && identity.userId !== "anonymous-user" ? (
            <div className="flex items-center gap-2">
              <Link
                href="/settings"
                className="hidden md:inline-flex items-center gap-2 px-3 min-h-[44px] rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] hover:text-white"
              >
                <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
                <span className="truncate max-w-[140px]">{identity.label}</span>
              </Link>
              <button
                onClick={handleSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--accent-crimson)] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-[oklch(0.14_0.02_165)] font-bold text-xs transition-opacity"
            >
              <User className="w-4 h-4" />
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};
