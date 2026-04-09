import { buildEvidencePack } from "@/lib/retrieval";
import { findPage } from "@/lib/knowledge";
import { saveAnswer } from "@/lib/storage";
import { DEMO_NOW } from "@/lib/time";
import {
  AnswerDecision,
  Citation,
  ClaimDecision,
  EvidencePack,
  ScopeTag,
  StudentProfile,
  Topic,
} from "@/lib/types";

function sourceLinkForScope(scopeTag: ScopeTag): { label: string; url: string } {
  switch (scopeTag) {
    case "unsupported_school_specific":
      return {
        label: "Use the target college's official admissions or financial aid site.",
        url: "https://www.commonapp.org/explore/",
      };
    case "unsupported_international":
      return {
        label: "V1 does not cover international or visa guidance.",
        url: "https://studyinthestates.dhs.gov/",
      };
    case "unsupported_prediction":
      return {
        label: "Admissions odds are out of scope for verified answering.",
        url: "https://www.commonapp.org/apply/",
      };
    default:
      return {
        label: "Review the official source family for the latest guidance.",
        url: "https://studentaid.gov/",
      };
  }
}

function buildSupportedAnswer(pack: EvidencePack): { answerMarkdown: string; claims: ClaimDecision[] } {
  const claims = pack.items.slice(0, 3).map((item) => ({
    text: item.claimText,
    evidenceIds: [item.id],
    supported: true,
  }));

  const intro =
    pack.classification.topic === "testing"
      ? "Here’s the verified testing guidance I can support from official sources:"
      : pack.classification.topic === "financial_aid"
        ? "Here’s the verified financial-aid guidance I can support from official sources:"
        : "Here’s the verified guidance I can support from official sources:";

  const body = claims
    .map((claim, index) => `- ${claim.text} [${index + 1}]`)
    .join("\n");

  return {
    answerMarkdown: `${intro}\n\n${body}`,
    claims,
  };
}

function verifyClaims(claims: ClaimDecision[], pack: EvidencePack): boolean {
  return claims.every((claim) =>
    claim.evidenceIds.every((evidenceId) => {
      const item = pack.items.find((entry) => entry.id === evidenceId);
      return Boolean(item && claim.text === item.claimText);
    }),
  );
}

function buildRefusal(
  scopeTag: ScopeTag,
  reason: string,
  citations: Citation[] = [],
): Pick<AnswerDecision, "status" | "scopeTag" | "answerMarkdown" | "refusalReason" | "claims" | "citations"> {
  const helper = sourceLinkForScope(scopeTag);

  return {
    status: scopeTag === "profile_required" ? "needs_clarification" : "cannot_verify",
    scopeTag,
    answerMarkdown: `I can’t verify that safely in the current scope.\n\n${reason}\n\nRelevant official path: [${helper.label}](${helper.url})`,
    refusalReason: reason,
    claims: [],
    citations,
  };
}

export async function runChatDecision(input: {
  message: string;
  profile?: StudentProfile;
  selectedTopic?: Topic;
}): Promise<AnswerDecision> {
  const pack = await buildEvidencePack(input);

  if (!pack.classification.supported) {
    return saveAnswer({
      id: crypto.randomUUID(),
      question: input.message,
      ...buildRefusal(
        pack.classification.scopeTag,
        "This assistant only answers U.S. first-year, official-source questions inside the verified scope.",
      ),
      followUpQuestion: undefined,
      retrievalNotes: pack.retrievalNotes,
      lastVerifiedAt: pack.lastVerifiedAt,
      createdAt: DEMO_NOW,
    });
  }

  if (pack.classification.requiresProfile && !input.profile) {
    return saveAnswer({
      id: crypto.randomUUID(),
      question: input.message,
      ...buildRefusal(
        "profile_required",
        "Save your graduation year, state, and testing status first so the checklist can stay specific and source-bound.",
      ),
      followUpQuestion: pack.classification.followUpQuestion,
      retrievalNotes: pack.retrievalNotes,
      lastVerifiedAt: pack.lastVerifiedAt,
      createdAt: DEMO_NOW,
    });
  }

  if (pack.items.length === 0) {
    return saveAnswer({
      id: crypto.randomUUID(),
      question: input.message,
      ...buildRefusal(
        "insufficient_evidence",
        "I couldn’t find enough verified evidence in the current official-source library to answer that without guessing.",
      ),
      followUpQuestion: undefined,
      retrievalNotes: pack.retrievalNotes,
      lastVerifiedAt: pack.lastVerifiedAt,
      createdAt: DEMO_NOW,
    });
  }

  const supportedAnswer = buildSupportedAnswer(pack);

  if (!verifyClaims(supportedAnswer.claims, pack)) {
    return saveAnswer({
      id: crypto.randomUUID(),
      question: input.message,
      ...buildRefusal(
        "insufficient_evidence",
        "The answer draft could not be fully linked back to verified evidence, so it was discarded.",
        pack.citations,
      ),
      followUpQuestion: undefined,
      retrievalNotes: [...pack.retrievalNotes, "Claim verification failed."],
      lastVerifiedAt: pack.lastVerifiedAt,
      createdAt: DEMO_NOW,
    });
  }

  const citations = pack.citations.map((citation, index) => {
    const page = findPage(pack.items[index]?.sourcePageId ?? "");

    return {
      ...citation,
      title: page?.title ?? citation.title,
    };
  });

  return saveAnswer({
    id: crypto.randomUUID(),
    question: input.message,
    status: "supported",
    scopeTag: "supported",
    answerMarkdown: supportedAnswer.answerMarkdown,
    claims: supportedAnswer.claims,
    citations,
    retrievalNotes: pack.retrievalNotes,
    lastVerifiedAt: pack.lastVerifiedAt,
    createdAt: DEMO_NOW,
  });
}
