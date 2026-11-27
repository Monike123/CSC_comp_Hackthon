import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "RehabCoach.AI — Clinical Biomechanics & Telemetry Coach",
  description:
    "Monocular physiotherapy coaching across 10 clinical movement modules with real-time goniometry, compensation detection, and SOAP telemetry.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased selection:bg-[oklch(0.74_0.16_165_/_0.28)] selection:text-white">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-6 px-4 sm:px-6 lg:px-8 mt-auto">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
            <p>
              RehabCoach.AI provides automated movement telemetry for educational and supervised physiotherapy guidance, not emergency diagnosis.
            </p>
            <nav aria-label="Legal navigation" className="flex flex-wrap items-center gap-5 shrink-0">
              <Link href="/legal/privacy" className="hover:text-[var(--text-primary)] transition-colors py-1">
                Privacy policy
              </Link>
              <Link href="/legal/terms" className="hover:text-[var(--text-primary)] transition-colors py-1">
                Terms &amp; conditions
              </Link>
              <Link href="/legal/consent" className="hover:text-[var(--text-primary)] transition-colors py-1">
                Tele-rehab consent
              </Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
