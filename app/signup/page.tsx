"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 12) {
      setError("Password must be at least 12 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    toast({
      title: "Operator Provisioning",
      description:
        "Configure NODEPULSE_DEMO_EMAIL and a bcrypt NODEPULSE_DEMO_PASSWORD_HASH in your environment, then sign in.",
    });
    router.replace("/login");
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-background px-4">
      <form
        className="bg-card border p-8 rounded-md shadow-lg w-full max-w-md"
        onSubmit={handleSubmit}
      >
        <h1 className="text-2xl font-semibold mb-2">Operator Setup</h1>
        <p className="text-sm text-muted-foreground mb-6">
          Self-hosted instances authorize the operator via environment variables
          rather than open registration.
        </p>
        {error && (
          <div className="text-sm text-red-500 mb-4" role="alert">
            {error}
          </div>
        )}
        <div className="mb-4">
          <label
            htmlFor="signup-email"
            className="block text-sm font-medium text-foreground"
          >
            Operator Email
          </label>
          <input
            id="signup-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 p-2 w-full border bg-background rounded-md focus:ring focus:ring-primary focus:border-primary"
            autoComplete="email"
            required
          />
        </div>
        <div className="mb-4">
          <label
            htmlFor="signup-password"
            className="block text-sm font-medium text-foreground"
          >
            Password
          </label>
          <input
            id="signup-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 p-2 w-full border bg-background rounded-md focus:ring focus:ring-primary focus:border-primary"
            autoComplete="new-password"
            required
          />
        </div>
        <div className="mb-6">
          <label
            htmlFor="signup-confirm"
            className="block text-sm font-medium text-foreground"
          >
            Confirm Password
          </label>
          <input
            id="signup-confirm"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1 p-2 w-full border bg-background rounded-md focus:ring focus:ring-primary focus:border-primary"
            autoComplete="new-password"
            required
          />
        </div>
        <button
          type="submit"
          className="w-full bg-primary text-primary-foreground p-2 rounded-md hover:bg-primary/90 focus:outline-none focus:ring focus:ring-primary"
        >
          Continue to Login
        </button>
        <p className="text-xs text-muted-foreground mt-4 text-center">
          Already configured?{" "}
          <Link href="/login" className="underline hover:text-foreground">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
