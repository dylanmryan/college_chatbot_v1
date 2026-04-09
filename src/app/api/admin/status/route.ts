import { NextResponse } from "next/server";
import { getAdminDashboard } from "@/lib/admin";

export async function GET() {
  return NextResponse.json(getAdminDashboard());
}
