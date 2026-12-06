import NextAuth from "next-auth";
import type { NextRequest } from "next/server";
import { getAuthOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: {
    nextauth: string[];
  };
};

async function authHandler(req: NextRequest, context: RouteContext) {
  const handler = NextAuth(getAuthOptions());
  return handler(req, context);
}

export { authHandler as GET, authHandler as POST };
