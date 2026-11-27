import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Instrument_Sans, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["500", "700"],
});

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
      <body
        className={`${instrumentSans.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} min-h-screen flex flex-col antialiased selection:bg-[oklch(0.74_0.16_165_/_0.28)] selection:text-white`}
      >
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
