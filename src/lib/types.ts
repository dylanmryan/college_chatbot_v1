export type Topic =
  | "application"
  | "financial_aid"
  | "testing"
  | "timeline"
  | "documents"
  | "general";

export type Volatility = "stable" | "volatile";

export type ParserType =
  | "article"
  | "sat_dates"
  | "act_dates"
  | "css_overview"
  | "fafsa_steps";

export type SourceStatus = "healthy" | "stale" | "error";

export type ScopeTag =
  | "supported"
  | "unsupported_school_specific"
  | "unsupported_international"
  | "unsupported_prediction"
  | "unsupported_essay_scoring"
  | "unsupported_legal_tax"
  | "profile_required"
  | "insufficient_evidence";

export type AnswerStatus = "supported" | "needs_clarification" | "cannot_verify";

export interface SourceRegistryEntry {
  id: string;
  family: string;
  domain: string;
  topic: Topic;
  trustRank: number;
  allowedAnswerUses: string[];
  volatility: Volatility;
  parserType: ParserType;
  crawlCadenceHours: number;
  homepageUrl: string;
}

export interface SourcePage {
  id: string;
  sourceId: string;
  title: string;
  canonicalUrl: string;
  topic: Topic;
  volatility: Volatility;
  parserType: ParserType;
  freshnessSlaHours: number;
  lastVerifiedAt: string;
  status: SourceStatus;
  summary: string;
  keywords: string[];
}

export interface PageSnapshot {
  id: string;
  pageId: string;
  fetchedAt: string;
  extractionStatus: "ready" | "failed";
  normalizedHash: string;
  html: string;
  text: string;
}

export interface Chunk {
  id: string;
  pageId: string;
  snapshotId: string;
  topic: Topic;
  content: string;
  claimText: string;
  keywords: string[];
}

export interface VerifiedFact {
  id: string;
  pageId: string;
  snapshotId: string;
  topic: Topic;
  factType: string;
  label: string;
  value: string;
  claimText: string;
  keywords: string[];
  effectiveFrom?: string;
  effectiveTo?: string;
  parserConfidence: number;
  invalidated: boolean;
}

export interface Citation {
  id: string;
  label: string;
  url: string;
  title: string;
  snippet: string;
  evidenceId: string;
  lastVerifiedAt: string;
  anchor?: string;
}

export interface StudentProfile {
  id: string;
  sessionId?: string;
  graduationYear: number;
  state: string;
  testingStatus: "planning" | "registered" | "completed" | "test_optional";
  applicationRoundTargets: Array<"early_action" | "early_decision" | "regular_decision">;
  intendedColleges: string[];
  budgetSensitivity?: "low" | "medium" | "high";
  firstGeneration?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QueryClassification {
  topic: Topic;
  supported: boolean;
  scopeTag: ScopeTag;
  riskLevel: "low" | "medium" | "high";
  requiresFreshnessCheck: boolean;
  requiresProfile: boolean;
  followUpQuestion?: string;
}

export interface EvidenceItem {
  id: string;
  kind: "fact" | "chunk";
  topic: Topic;
  text: string;
  claimText: string;
  keywords: string[];
  citation: Citation;
  sourcePageId: string;
  sourceId: string;
  volatility: Volatility;
}

export interface EvidencePack {
  question: string;
  selectedTopic?: Topic;
  profileSummary?: string;
  classification: QueryClassification;
  items: EvidenceItem[];
  citations: Citation[];
  lastVerifiedAt?: string;
  retrievalNotes: string[];
}

export interface ClaimDecision {
  text: string;
  evidenceIds: string[];
  supported: boolean;
}

export interface AnswerDecision {
  id: string;
  question: string;
  status: AnswerStatus;
  scopeTag: ScopeTag;
  answerMarkdown: string;
  refusalReason?: string;
  followUpQuestion?: string;
  claims: ClaimDecision[];
  citations: Citation[];
  retrievalNotes: string[];
  lastVerifiedAt?: string;
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  bucket: string;
  citations: Citation[];
  freshnessTimestamp: string;
}

export interface Checklist {
  id: string;
  profileId: string;
  createdAt: string;
  items: ChecklistItem[];
}

export interface GoldenEvalCase {
  id: string;
  prompt: string;
  expectedStatus: AnswerStatus;
  requiredSourceFamilies: string[];
}

export interface GoldenEvalResult {
  versionTag: string;
  runAt: string;
  passed: number;
  failed: number;
  results: Array<{
    caseId: string;
    passed: boolean;
    actualStatus: AnswerStatus;
    expectedStatus: AnswerStatus;
    missingFamilies: string[];
  }>;
}

export interface AdminDashboard {
  sourceCount: number;
  pageCount: number;
  volatilePageCount: number;
  stalePageCount: number;
  latestVerificationAt?: string;
  sources: SourceRegistryEntry[];
  pages: SourcePage[];
  latestEval: GoldenEvalResult;
}
