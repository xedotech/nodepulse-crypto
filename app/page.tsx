"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";

const Blob = () => (
  <motion.div
    className="absolute w-64 h-64 rounded-full bg-primary opacity-30 blur-3xl"
    style={{ top: "-100px", left: "-100px" }}
    animate={{
      x: [0, 100, 0, -100, 0],
      y: [0, 50, 100, 50, 0],
      rotate: [0, 360],
      scale: [1, 1.2, 1],
    }}
    transition={{
      duration: 10,
      repeat: Infinity,
      repeatType: "loop",
      ease: "easeInOut",
    }}
  />
);

export default function HomePage() {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden px-6">
      <Blob />
      <div className="container max-w-3xl text-center relative z-10">
        <span className="inline-block text-xs uppercase tracking-widest text-muted-foreground border rounded-full px-3 py-1 mb-4">
          DePIN Node Telemetry &amp; Yield Suite
        </span>
        <h1 className="text-4xl font-bold text-balance mb-4">
          NodePulse Crypto
        </h1>
        <p className="text-lg text-muted-foreground mb-8">
          Monitor decentralized bandwidth nodes, track real-time SLA health
          scores, and estimate staking &amp; epoch rewards with a hardened
          Next.js operator dashboard.
        </p>
        <div className="flex justify-center gap-4">
          <Link href="/dashboard">
            <button className="bg-primary text-primary-foreground py-3 px-6 rounded-md hover:bg-primary/90 font-medium">
              Open Dashboard
            </button>
          </Link>
          <Link href="/learn-more">
            <button className="border border-input py-3 px-6 rounded-md hover:bg-secondary hover:text-secondary-foreground font-medium">
              Learn More
            </button>
          </Link>
        </div>
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
          <div className="p-6 rounded-md bg-card border shadow-sm">
            <h2 className="text-2xl font-semibold mb-1">SLA Telemetry</h2>
            <p className="text-sm text-muted-foreground">
              Weighted health scoring across uptime, latency, and packet loss.
            </p>
          </div>
          <div className="p-6 rounded-md bg-card border shadow-sm">
            <h2 className="text-2xl font-semibold mb-1">Yield Engine</h2>
            <p className="text-sm text-muted-foreground">
              Deterministic APY &amp; daily epoch payouts based on bandwidth and stake.
            </p>
          </div>
          <div className="p-6 rounded-md bg-card border shadow-sm">
            <h2 className="text-2xl font-semibold mb-1">Fail-Closed Auth</h2>
            <p className="text-sm text-muted-foreground">
              Session-gated API routes with bcrypt/SHA-256 verification and strict validation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
