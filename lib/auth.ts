import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { authorizeDemoCredentials, resolveAuthSecret } from "@/lib/auth-core";

/**
 * Builds NextAuth v4 options dynamically so secret resolution runs at request
 * time in production (failing closed when NEXTAUTH_SECRET is missing) while
 * allowing Next.js build-time route collection to succeed cleanly.
 */
export function getAuthOptions(): NextAuthOptions {
  return {
    providers: [
      CredentialsProvider({
        name: "Credentials",
        credentials: {
          email: { label: "Email", type: "email" },
          password: { label: "Password", type: "password" },
        },
        async authorize(credentials) {
          return authorizeDemoCredentials(credentials);
        },
      }),
    ],
    session: {
      strategy: "jwt",
    },
    secret: resolveAuthSecret(),
    callbacks: {
      async jwt({ token, user }) {
        if (user) {
          token.id = user.id;
          token.email = user.email;
          token.name = user.name;
        }
        return token;
      },
      async session({ session, token }) {
        if (session.user) {
          session.user.id = typeof token.id === "string" ? token.id : undefined;
          session.user.email = token.email ?? session.user.email;
          session.user.name = token.name ?? session.user.name;
        }
        return session;
      },
    },
    pages: {
      signIn: "/login",
    },
  };
}
