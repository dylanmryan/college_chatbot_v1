import { buildEvidenceItems, findPage, getSourceRegistry, isPageStale } from "@/lib/knowledge";
import { classifyQuery } from "@/lib/classifier";
import { keywordScore, tokenize } from "@/lib/text";
import { DEMO_NOW } from "@/lib/time";
import {
  EvidenceItem,
  EvidencePack,
  QueryClassification,
  StudentProfile,
  Topic,
} from "@/lib/types";
import { verifyVolatilePage } from "@/lib/worker/verification";

function topicMatches(itemTopic: Topic, targetTopic: Topic): boolean {
  if (targetTopic === "general") {
    return true;
  }

  if (targetTopic === "timeline") {
    return itemTopic === "application" || itemTopic === "financial_aid" || itemTopic === "testing";
  }

  if (targetTopic === "documents") {
    return itemTopic === "documents" || itemTopic === "application" || itemTopic === "general";
  }

  return itemTopic === targetTopic;
}

function sortByScore(
  items: EvidenceItem[],
  queryTokens: string[],
  selectedTopic: Topic,
): EvidenceItem[] {
  return [...items].sort((left, right) => {
    const leftScore =
      keywordScore(left.keywords, queryTokens) +
      (left.kind === "fact" ? 5 : 2) +
      (topicMatches(left.topic, selectedTopic) ? 4 : 0);
    const rightScore =
      keywordScore(right.keywords, queryTokens) +
      (right.kind === "fact" ? 5 : 2) +
      (topicMatches(right.topic, selectedTopic) ? 4 : 0);

    return rightScore - leftScore;
  });
}

function profileSummary(profile?: StudentProfile): string | undefined {
  if (!profile) {
    return undefined;
  }

  return [
    `Graduation year: ${profile.graduationYear}`,
    `State: ${profile.state}`,
    `Testing status: ${profile.testingStatus}`,
    `Rounds: ${profile.applicationRoundTargets.join(", ") || "not set"}`,
  ].join(" | ");
}

async function freshnessPass(items: EvidenceItem[], classification: QueryClassification) {
  if (!classification.requiresFreshnessCheck) {
    return { items, lastVerifiedAt: undefined };
  }

  const pageIds = Array.from(new Set(items.map((item) => item.sourcePageId)));
  let lastVerifiedAt: string | undefined;

  for (const pageId of pageIds) {
    const page = findPage(pageId);

    if (!page || page.volatility !== "volatile") {
      continue;
    }

    if (isPageStale(page, DEMO_NOW)) {
      await verifyVolatilePage(pageId);
    }

    lastVerifiedAt = !lastVerifiedAt || page.lastVerifiedAt > lastVerifiedAt ? page.lastVerifiedAt : lastVerifiedAt;
  }

  return {
    items,
    lastVerifiedAt,
  };
}

export async function buildEvidencePack(input: {
  message: string;
  selectedTopic?: Topic;
  profile?: StudentProfile;
}): Promise<EvidencePack> {
  const classification = classifyQuery(input.message, input.selectedTopic);

  if (!classification.supported) {
    return {
      question: input.message,
      selectedTopic: input.selectedTopic,
      profileSummary: profileSummary(input.profile),
      classification,
      items: [],
      citations: [],
      retrievalNotes: ["Query classified as unsupported for the verified scope."],
    };
  }

  if (classification.requiresProfile && !input.profile) {
    return {
      question: input.message,
      selectedTopic: input.selectedTopic,
      profileSummary: undefined,
      classification,
      items: [],
      citations: [],
      retrievalNotes: ["A saved student profile is required before timeline generation."],
    };
  }

  const queryTokens = tokenize(input.message);
  const selectedTopic = classification.topic;
  const candidates = buildEvidenceItems().filter((item) => topicMatches(item.topic, selectedTopic));
  const ranked = sortByScore(candidates, queryTokens, selectedTopic).slice(0, 4);
  const freshnessResult = await freshnessPass(ranked, classification);
  const citations = freshnessResult.items.map((item) => item.citation);
  const sourceFamilies = Array.from(
    new Set(
      freshnessResult.items.map((item) => {
        const source = getSourceRegistry().find((entry) => entry.id === item.sourceId);
        return source?.family ?? item.sourceId;
      }),
    ),
  );

  return {
    question: input.message,
    selectedTopic: input.selectedTopic,
    profileSummary: profileSummary(input.profile),
    classification,
    items: freshnessResult.items,
    citations,
    lastVerifiedAt:
      freshnessResult.lastVerifiedAt ??
      citations
        .map((citation) => citation.lastVerifiedAt)
        .sort((left, right) => right.localeCompare(left))[0],
    retrievalNotes: [
      `Selected topic: ${selectedTopic}`,
      `Retrieved ${freshnessResult.items.length} evidence items`,
      `Source families: ${sourceFamilies.join(", ") || "none"}`,
    ],
  };
}
