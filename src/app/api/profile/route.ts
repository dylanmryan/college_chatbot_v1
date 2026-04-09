import { NextResponse } from "next/server";
import { saveProfile } from "@/lib/storage";
import { DEMO_NOW } from "@/lib/time";
import { StudentProfile } from "@/lib/types";

interface ProfileBody {
  profileId?: string;
  sessionId?: string;
  graduationYear?: number;
  state?: string;
  testingStatus?: StudentProfile["testingStatus"];
  applicationRoundTargets?: StudentProfile["applicationRoundTargets"];
  intendedColleges?: string[];
  budgetSensitivity?: StudentProfile["budgetSensitivity"];
  firstGeneration?: boolean;
}

export async function POST(request: Request) {
  const body = (await request.json()) as ProfileBody;

  if (
    !body.graduationYear ||
    !body.state ||
    !body.testingStatus ||
    !body.applicationRoundTargets?.length
  ) {
    return NextResponse.json(
      { error: "Graduation year, state, testing status, and application rounds are required." },
      { status: 400 },
    );
  }

  const profile: StudentProfile = {
    id: body.profileId ?? crypto.randomUUID(),
    sessionId: body.sessionId,
    graduationYear: body.graduationYear,
    state: body.state.toUpperCase(),
    testingStatus: body.testingStatus,
    applicationRoundTargets: body.applicationRoundTargets,
    intendedColleges: body.intendedColleges ?? [],
    budgetSensitivity: body.budgetSensitivity,
    firstGeneration: body.firstGeneration,
    createdAt: DEMO_NOW,
    updatedAt: DEMO_NOW,
  };

  return NextResponse.json(saveProfile(profile));
}
