"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error || !res?.ok) {
        setError("Invalid credentials or operator auth is not configured.");
        return;
      }

      router.replace("/dashboard");
    } catch {
      setError("Unable to complete sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-background px-4">
      <form
        className="bg-card border p-8 rounded-md shadow-lg w-full max-w-md"
        onSubmit={handleSubmit}
      >
        <h1 className="text-2xl font-semibold mb-2">Operator Login</h1>
        <p className="text-sm text-muted-foreground mb-6">
          Sign in with your configured NodePulse Crypto operator credentials.
        </p>
        {error && (
          <div className="text-sm text-red-500 mb-4" role="alert">
            {error}
          </div>
        )}
        <div className="mb-4">
          <label
            htmlFor="login-email"
            className="block text-sm font-medium text-foreground"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 p-2 w-full border bg-background rounded-md focus:ring focus:ring-primary focus:border-primary"
            autoComplete="email"
            required
          />
        </div>
        <div className="mb-6">
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-foreground"
          >
            Password
          </label>
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 p-2 w-full border bg-background rounded-md focus:ring focus:ring-primary focus:border-primary"
            autoComplete="current-password"
            required
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-primary text-primary-foreground p-2 rounded-md hover:bg-primary/90 focus:outline-none focus:ring focus:ring-primary disabled:opacity-50"
        >
          {submitting ? "Signing in..." : "Login"}
        </button>
        <p className="text-xs text-muted-foreground mt-4 text-center">
          New operator?{" "}
          <Link href="/signup" className="underline hover:text-foreground">
            Setup instructions
          </Link>
        </p>
      </form>
    </div>
  );
}
