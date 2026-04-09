import { NextResponse } from "next/server";
import { getChecklist } from "@/lib/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const params = await context.params;
  const checklist = getChecklist(params.id);

  if (!checklist) {
    return NextResponse.json({ error: "Checklist not found." }, { status: 404 });
  }

  return NextResponse.json(checklist);
}
