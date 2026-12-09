import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import { detectStorageProvider } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authenticated = verifyAdminRequest(request);
  const storageProvider = authenticated
    ? await detectStorageProvider()
    : undefined;

  return NextResponse.json({
    authenticated,
    ...(storageProvider ? { storageProvider } : {}),
  });
}
