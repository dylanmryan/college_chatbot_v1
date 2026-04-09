import { goldenCases } from "@/lib/data/seed";
import { runChatDecision } from "@/lib/chat-engine";
import { getPageSnapshots, getSourcePages, getSourceRegistry } from "@/lib/knowledge";
import { hashString } from "@/lib/text";
import { GoldenEvalResult, PageSnapshot, VerifiedFact } from "@/lib/types";
import { DEMO_NOW } from "@/lib/time";
import { parseActDatesHtml, parseSatDatesHtml } from "@/lib/worker/extractors";

export async function crawlSource(sourceId: string): Promise<PageSnapshot[]> {
  const source = getSourceRegistry().find((entry) => entry.id === sourceId);

  if (!source) {
    throw new Error(`Unknown source: ${sourceId}`);
  }

  return getPageSnapshots().filter((snapshot) => {
    const page = getSourcePages().find((entry) => entry.id === snapshot.pageId);
    return page?.sourceId === source.id;
  });
}

export async function extractSnapshot(snapshotId: string): Promise<PageSnapshot> {
  const snapshot = getPageSnapshots().find((entry) => entry.id === snapshotId);

  if (!snapshot) {
    throw new Error(`Unknown snapshot: ${snapshotId}`);
  }

  return {
    ...snapshot,
    normalizedHash: hashString(snapshot.text),
  };
}

export async function buildFacts(snapshotId: string): Promise<VerifiedFact[]> {
  const snapshot = getPageSnapshots().find((entry) => entry.id === snapshotId);

  if (!snapshot) {
    throw new Error(`Unknown snapshot: ${snapshotId}`);
  }

  if (snapshot.pageId === "sat-dates") {
    return parseSatDatesHtml(snapshot.html);
  }

  if (snapshot.pageId === "act-dates") {
    return parseActDatesHtml(snapshot.html);
  }

  return [];
}

export async function embedChunks(snapshotId: string): Promise<Array<{ id: string; vector: number[] }>> {
  const snapshot = getPageSnapshots().find((entry) => entry.id === snapshotId);

  if (!snapshot) {
    throw new Error(`Unknown snapshot: ${snapshotId}`);
  }

  const vector = snapshot.text
    .split(/\s+/)
    .slice(0, 10)
    .map((token) => token.length / 10);

  return [{ id: snapshot.id, vector }];
}

export async function runGoldenEval(versionTag: string): Promise<GoldenEvalResult> {
  const results = await Promise.all(
    goldenCases.map(async (testCase) => {
      const decision = await runChatDecision({
        message: testCase.prompt,
      });
      const families = new Set(
        decision.citations
          .map((citation) => {
            const page = getSourcePages().find((entry) => entry.canonicalUrl === citation.url);
            const source = getSourceRegistry().find((entry) => entry.id === page?.sourceId);
            return source?.family;
          })
          .filter((family): family is string => Boolean(family)),
      );
      const missingFamilies = testCase.requiredSourceFamilies.filter((family) => {
        return !families.has(family);
      });

      return {
        caseId: testCase.id,
        passed:
          decision.status === testCase.expectedStatus && missingFamilies.length === 0,
        actualStatus: decision.status,
        expectedStatus: testCase.expectedStatus,
        missingFamilies,
      };
    }),
  );

  return {
    versionTag,
    runAt: DEMO_NOW,
    passed: results.filter((result) => result.passed).length,
    failed: results.filter((result) => !result.passed).length,
    results,
  };
}
