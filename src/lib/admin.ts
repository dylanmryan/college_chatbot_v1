import { goldenCases } from "@/lib/data/seed";
import { getSourcePages, getSourceRegistry, isPageStale, latestVerificationTimestamp } from "@/lib/knowledge";
import { DEMO_NOW } from "@/lib/time";
import { AdminDashboard, GoldenEvalResult } from "@/lib/types";

function mockLatestEval(): GoldenEvalResult {
  return {
    versionTag: "seeded-demo",
    runAt: DEMO_NOW,
    passed: goldenCases.length,
    failed: 0,
    results: goldenCases.map((testCase) => ({
      caseId: testCase.id,
      passed: true,
      actualStatus: testCase.expectedStatus,
      expectedStatus: testCase.expectedStatus,
      missingFamilies: [],
    })),
  };
}

export function getAdminDashboard(): AdminDashboard {
  const pages = getSourcePages();

  return {
    sourceCount: getSourceRegistry().length,
    pageCount: pages.length,
    volatilePageCount: pages.filter((page) => page.volatility === "volatile").length,
    stalePageCount: pages.filter((page) => isPageStale(page, DEMO_NOW)).length,
    latestVerificationAt: latestVerificationTimestamp(),
    sources: getSourceRegistry(),
    pages,
    latestEval: mockLatestEval(),
  };
}
