"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  History,
  LayoutDashboard,
  ClipboardList,
  Settings,
  User,
  LogOut,
  Lock,
  Menu,
  X,
} from "lucide-react";
import { clearStoredSession, getActiveIdentity, ActiveIdentity } from "@/lib/supabase";

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [identity, setIdentity] = useState<ActiveIdentity | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    getActiveIdentity().then(setIdentity);
    setMenuOpen(false);
  }, [pathname]);

  const handleSignOut = () => {
    clearStoredSession();
    setIdentity({ userId: "anonymous-user", label: "Guest Patient", isDemo: true, profile: null });
    setMenuOpen(false);
    router.push("/auth");
  };

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/plans", label: "Session plan", icon: ClipboardList },
    { href: "/coach", label: "Live coach", icon: Activity },
    { href: "/progress", label: "History", icon: History },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  const isSignedIn = Boolean(identity && identity.userId !== "anonymous-user");

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--border-hairline)] bg-[oklch(0.145_0.014_238_/_0.94)] backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 shrink-0 min-h-[44px]">
          <div className="w-9 h-9 rounded-lg bg-[var(--accent-primary-dim)] border border-[oklch(0.74_0.16_165_/_0.35)] flex items-center justify-center text-[var(--accent-primary)]">
            <Activity className="w-5 h-5" />
          </div>
          <span className="font-display text-base font-bold text-[var(--text-primary)]">
            RehabCoach.AI
          </span>
        </Link>

        <div className="flex items-center gap-2 shrink-0">
          {isSignedIn ? (
            <>
              <span className="hidden sm:inline-block text-xs text-[var(--text-secondary)] pr-1 truncate max-w-[160px]">
                {identity?.label}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-crimson)] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          ) : (
            <Link
              href="/auth"
              className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-[oklch(0.14_0.02_165)] font-bold text-xs transition-opacity"
            >
              <User className="w-4 h-4" />
              <span>Sign in</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 sm:px-6 lg:px-8 py-3">
          <nav aria-label="Main menu" className="max-w-7xl mx-auto flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center justify-between gap-3 px-3.5 min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                    active
                      ? "bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]"
                      : "text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-elevated)]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {!isSignedIn && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-normal text-[var(--text-muted)]">
                      <Lock className="w-3 h-3" />
                      Sign in required
                    </span>
                  )}
                </Link>
              );
            })}
            {isSignedIn && (
              <button
                type="button"
                onClick={handleSignOut}
                className="sm:hidden flex items-center gap-3 px-3.5 min-h-[44px] rounded-lg text-sm font-semibold text-[oklch(0.82_0.14_20)] hover:bg-[var(--bg-elevated)] text-left cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Sign out ({identity?.label})</span>
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};
