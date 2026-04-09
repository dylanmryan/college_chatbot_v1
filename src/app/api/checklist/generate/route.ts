import { NextResponse } from "next/server";
import { generateChecklist } from "@/lib/checklist";
import { getProfile } from "@/lib/storage";

interface ChecklistBody {
  profileId?: string;
}

export async function POST(request: Request) {
  const body = (await request.json()) as ChecklistBody;

  if (!body.profileId) {
    return NextResponse.json(
      { error: "A saved profile is required before generating a checklist." },
      { status: 400 },
    );
  }

  const profile = getProfile(body.profileId);

  if (!profile) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  return NextResponse.json(generateChecklist(profile));
}
