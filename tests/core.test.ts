import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";
import { classifyQuery } from "@/lib/classifier";
import { generateChecklist } from "@/lib/checklist";
import { buildEvidencePack } from "@/lib/retrieval";
import { runChatDecision } from "@/lib/chat-engine";
import { parseActDatesHtml, parseSatDatesHtml } from "@/lib/worker/extractors";
import { StudentProfile } from "@/lib/types";

const sampleProfile: StudentProfile = {
  id: "profile-1",
  sessionId: "session-1",
  graduationYear: 2027,
  state: "IL",
  testingStatus: "planning",
  applicationRoundTargets: ["early_action", "regular_decision"],
  intendedColleges: ["UIUC"],
  budgetSensitivity: "medium",
  firstGeneration: true,
  createdAt: "2026-04-08T17:00:00.000Z",
  updatedAt: "2026-04-08T17:00:00.000Z",
};

test("SAT extractor parses confirmed rows from the frozen fixture", async () => {
  const html = await readFile(new URL("./fixtures/sat-dates.html", import.meta.url), "utf8");
  const facts = parseSatDatesHtml(html);

  assert.equal(facts.length, 2);
  assert.match(facts[0].claimText, /March 14, 2026/);
  assert.match(facts[0].claimText, /Feb\. 27, 2026/);
});

test("ACT extractor parses confirmed rows from the frozen fixture", async () => {
  const html = await readFile(new URL("./fixtures/act-dates.html", import.meta.url), "utf8");
  const facts = parseActDatesHtml(html);

  assert.equal(facts.length, 2);
  assert.match(facts[1].claimText, /April 11, 2026/);
  assert.match(facts[1].claimText, /March 24, 2026/);
});

test("classifier refuses unsupported prediction prompts", () => {
  const result = classifyQuery("What are my odds of getting into Northwestern?");
  assert.equal(result.supported, false);
  assert.equal(result.scopeTag, "unsupported_prediction");
});

test("evidence pack chooses official FAFSA evidence", async () => {
  const pack = await buildEvidencePack({
    message: "How long does FAFSA take to process after I submit it?",
  });

  assert.equal(pack.classification.topic, "financial_aid");
  assert.ok(pack.items.some((item) => item.claimText.includes("one to three days")));
});

test("chat engine returns supported answers with citations", async () => {
  const decision = await runChatDecision({
    message: "Does CSS Profile ever ask for a noncustodial parent?",
  });

  assert.equal(decision.status, "supported");
  assert.ok(decision.citations.length > 0);
  assert.ok(decision.answerMarkdown.includes("official sources"));
});

test("chat engine reaches Common App recommender evidence", async () => {
  const decision = await runChatDecision({
    message: "How do Common App recommenders get invited and who sends transcripts?",
  });

  assert.equal(decision.status, "supported");
  assert.ok(decision.citations.some((citation) => citation.url.includes("commonapp.org")));
});

test("chat engine reaches SAT fee waiver evidence", async () => {
  const decision = await runChatDecision({
    message: "What do SAT fee waivers cover?",
  });

  assert.equal(decision.status, "supported");
  assert.ok(
    decision.citations.some((citation) => citation.label === "SAT fee waiver benefits"),
  );
});

test("chat engine refuses school-specific requirement prompts", async () => {
  const decision = await runChatDecision({
    message: "What are the FAFSA requirements for Boston University?",
  });

  assert.equal(decision.status, "cannot_verify");
  assert.equal(decision.scopeTag, "unsupported_school_specific");
});

test("timeline requests need a profile", async () => {
  const decision = await runChatDecision({
    message: "Build my admissions checklist.",
    selectedTopic: "timeline",
  });

  assert.equal(decision.status, "needs_clarification");
  assert.equal(decision.scopeTag, "profile_required");
});

test("checklist generation stays citation-backed", () => {
  const checklist = generateChecklist(sampleProfile);

  assert.equal(checklist.profileId, sampleProfile.id);
  assert.ok(checklist.items.length >= 4);
  assert.ok(checklist.items.every((item) => item.citations.length > 0));
});
