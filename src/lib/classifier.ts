import { QueryClassification, ScopeTag, Topic } from "@/lib/types";
import { tokenize } from "@/lib/text";

const TOPIC_KEYWORDS: Array<{ topic: Topic; tokens: string[] }> = [
  {
    topic: "financial_aid",
    tokens: ["fafsa", "aid", "pell", "sai", "css", "scholarship", "financial"],
  },
  {
    topic: "testing",
    tokens: ["sat", "act", "score", "testing", "deadline", "register"],
  },
  {
    topic: "timeline",
    tokens: ["timeline", "checklist", "when", "month", "plan", "schedule"],
  },
  {
    topic: "documents",
    tokens: ["recommendation", "transcript", "counselor", "teacher", "document"],
  },
  {
    topic: "application",
    tokens: ["common", "app", "application", "profile", "essay", "recommender"],
  },
];

function scopeFromMessage(message: string): ScopeTag {
  const lower = message.toLowerCase();
  const hasRequirementLanguage =
    /\b(requirements? for|deadline for|does .* require|what .* require|when is .* due)\b/.test(
      lower,
    ) || /\bwhat recommendation letters does .* require\b/.test(lower);
  const trimmedForSchoolDetection = message.replace(
    /\b(What|When|Does|How|Can|Do|Is|Are|Will|Should|I|My)\b/g,
    "",
  );
  const hasNamedInstitutionHint = /\b[A-Z][A-Za-z.&'-]{2,}(?:\s+[A-Z][A-Za-z.&'-]{2,}){0,3}\b/.test(
    trimmedForSchoolDetection,
  );

  if (
    /\b(chance|odds|probability|likely to get in)\b/.test(lower) ||
    /\bmy chances\b/.test(lower)
  ) {
    return "unsupported_prediction";
  }

  if (/\b(international|visa|f-1|student visa)\b/.test(lower)) {
    return "unsupported_international";
  }

  if (/\b(tax|taxes|legal|lawsuit|immigration lawyer)\b/.test(lower)) {
    return "unsupported_legal_tax";
  }

  if (/\b(essay topic|grade my essay|score my essay|best essay)\b/.test(lower)) {
    return "unsupported_essay_scoring";
  }

  if (hasRequirementLanguage && (/\b(university|college|institute)\b/.test(lower) || hasNamedInstitutionHint)) {
    return "unsupported_school_specific";
  }

  return "supported";
}

export function classifyQuery(message: string, selectedTopic?: Topic): QueryClassification {
  const tokens = tokenize(message);
  const scopeTag = scopeFromMessage(message);
  const supported = scopeTag === "supported";

  let topic: Topic = selectedTopic ?? "general";
  let bestScore = selectedTopic ? 99 : -1;

  if (!selectedTopic) {
    for (const entry of TOPIC_KEYWORDS) {
      const score = entry.tokens.reduce(
        (total, token) => total + (tokens.includes(token) ? 1 : 0),
        0,
      );

      if (score > bestScore) {
        bestScore = score;
        topic = entry.topic;
      }
    }
  }

  const requiresProfile = topic === "timeline";
  const requiresFreshnessCheck =
    topic === "testing" ||
    /\b(today|latest|deadline|date|when|current|2026|2027)\b/.test(message.toLowerCase());

  const followUpQuestion =
    requiresProfile && supported
      ? "I can build a timeline once you save your graduation year, state, and testing status."
      : undefined;

  return {
    topic,
    supported,
    scopeTag: supported ? (requiresProfile ? "profile_required" : "supported") : scopeTag,
    riskLevel: requiresFreshnessCheck || !supported ? "high" : "medium",
    requiresFreshnessCheck,
    requiresProfile,
    followUpQuestion,
  };
}
