import type React from "react";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Shield, Home, Wallet, Network, BookOpen, LogIn } from "lucide-react";
import Link from "next/link";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/components/AuthProvider";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NodePulse Crypto",
  description:
    "Hardened Next.js DePIN node telemetry, reward & bandwidth dashboard",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.className} bg-background text-foreground min-h-screen flex`}
      >
        <AuthProvider>
          <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
            <aside className="w-16 border-r min-h-screen flex flex-col items-center py-4 gap-4">
              <Link href="/" className="mb-8" aria-label="NodePulse Crypto Home">
                <Shield className="w-8 h-8 text-primary" />
              </Link>
              <Link
                href="/dashboard"
                className="p-2 hover:text-foreground transition-colors"
                aria-label="Dashboard"
              >
                <Home className="w-6 h-6 text-muted-foreground" />
              </Link>
              <Link
                href="/dashboard#wallet"
                className="p-2 hover:text-foreground transition-colors"
                aria-label="Wallet & Rewards"
              >
                <Wallet className="w-6 h-6 text-muted-foreground" />
              </Link>
              <Link
                href="/dashboard#network"
                className="p-2 hover:text-foreground transition-colors"
                aria-label="Node Network"
              >
                <Network className="w-6 h-6 text-muted-foreground" />
              </Link>
              <Link
                href="/learn-more"
                className="p-2 hover:text-foreground transition-colors"
                aria-label="Architecture & Docs"
              >
                <BookOpen className="w-6 h-6 text-muted-foreground" />
              </Link>
              <Link
                href="/login"
                className="p-2 hover:text-foreground transition-colors mt-auto"
                aria-label="Operator Sign In"
              >
                <LogIn className="w-6 h-6 text-muted-foreground" />
              </Link>
            </aside>
            <main className="flex-1">{children}</main>
            <Toaster />
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
