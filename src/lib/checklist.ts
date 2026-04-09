import { citations } from "@/lib/data/seed";
import { saveChecklist } from "@/lib/storage";
import { DEMO_NOW } from "@/lib/time";
import { Checklist, ChecklistItem, StudentProfile } from "@/lib/types";

function checklistItem(
  id: string,
  title: string,
  description: string,
  bucket: string,
  citationIds: string[],
): ChecklistItem {
  return {
    id,
    title,
    description,
    bucket,
    citations: citations.filter((citation) => citationIds.includes(citation.id)),
    freshnessTimestamp: DEMO_NOW,
  };
}

export function generateChecklist(profile: StudentProfile): Checklist {
  const seniorYear = profile.graduationYear;
  const includesEarly = profile.applicationRoundTargets.some((round) =>
    round.startsWith("early"),
  );

  const items: ChecklistItem[] = [
    checklistItem(
      "profile-setup",
      "Build your Common App profile",
      "Complete your coursework, activities, and baseline application information so you can move quickly when schools open.",
      `Spring-Summer ${seniorYear - 1}`,
      ["citation-common-app-account", "citation-common-app-scale"],
    ),
    checklistItem(
      "fafsa-account",
      "Create StudentAid.gov accounts for required FAFSA contributors",
      "Make sure you and any required contributors can access your FAFSA sections before aid deadlines start compressing.",
      `Early Fall ${seniorYear}`,
      ["citation-fafsa-contributors", "citation-fafsa-free"],
    ),
    checklistItem(
      "fafsa-submit",
      "Submit FAFSA and watch the processing window",
      "Submit early enough to review the Submission Summary, fix errors, and complete any separate state-aid requirements.",
      `Fall-Winter ${seniorYear}`,
      ["citation-fafsa-processing", "citation-fafsa-summary", "citation-fafsa-state-aid"],
    ),
    checklistItem(
      "css-check",
      "Check whether your colleges require CSS Profile",
      "If a school uses CSS Profile for institutional aid, verify parent requirements and fee-waiver eligibility early.",
      `Fall ${seniorYear}`,
      ["citation-css-purpose", "citation-css-noncustodial", "citation-css-fee-waiver"],
    ),
  ];

  if (profile.testingStatus === "planning" || profile.testingStatus === "registered") {
    items.push(
      checklistItem(
        "testing-plan",
        "Confirm SAT or ACT registration timing",
        "Use the official testing calendars, and don’t wait until late-registration windows unless you need the flexibility.",
        includesEarly ? `Summer-Early Fall ${seniorYear}` : `Summer-Fall ${seniorYear}`,
        ["citation-sat-late-registration", "citation-act-midnight-central"],
      ),
    );
  }

  return saveChecklist({
    id: crypto.randomUUID(),
    profileId: profile.id,
    createdAt: DEMO_NOW,
    items,
  });
}
