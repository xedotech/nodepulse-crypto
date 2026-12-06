import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { isValidNodeId } from "@/lib/auth-core";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getServerSession(getAuthOptions());
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const nodeId =
    typeof body === "object" && body !== null && "nodeId" in body
      ? (body as { nodeId?: unknown }).nodeId
      : undefined;

  if (!isValidNodeId(nodeId)) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Invalid nodeId. Must be 2-64 alphanumeric, hyphen, or underscore characters.",
      },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: true,
    nodeId,
    status: "active",
    startedAt: new Date().toISOString(),
    message: "Node telemetry session started.",
  });
}
