"use client";

import Link from "next/link";
import { useEffect, useState, startTransition } from "react";
import { formatDate } from "@/lib/time";
import { AdminDashboard, AnswerDecision, Checklist, StudentProfile, Topic } from "@/lib/types";

type ProfileDraft = {
  profileId?: string;
  graduationYear: number;
  state: string;
  testingStatus: StudentProfile["testingStatus"];
  applicationRoundTargets: StudentProfile["applicationRoundTargets"];
  intendedColleges: string;
  budgetSensitivity: NonNullable<StudentProfile["budgetSensitivity"]>;
  firstGeneration: boolean;
};

const initialProfileDraft: ProfileDraft = {
  graduationYear: 2027,
  state: "IL",
  testingStatus: "planning",
  applicationRoundTargets: ["regular_decision"],
  intendedColleges: "",
  budgetSensitivity: "medium",
  firstGeneration: false,
};

const topicOptions: Array<{ value: Topic | ""; label: string }> = [
  { value: "", label: "Auto-detect topic" },
  { value: "application", label: "Application basics" },
  { value: "financial_aid", label: "Financial aid" },
  { value: "testing", label: "SAT / ACT" },
  { value: "timeline", label: "Checklist / timeline" },
];

function classNames(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export function HomeShell({ initialAdmin }: { initialAdmin: AdminDashboard }) {
  const [profileDraft, setProfileDraft] = useState<ProfileDraft>(initialProfileDraft);
  const [savedProfile, setSavedProfile] = useState<StudentProfile | null>(null);
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [question, setQuestion] = useState("What should I know before I submit FAFSA?");
  const [selectedTopic, setSelectedTopic] = useState<Topic | "">("");
  const [answer, setAnswer] = useState<AnswerDecision | null>(null);
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [sessionId] = useState<string>(() => crypto.randomUUID());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const existingProfileId = window.localStorage.getItem("copilot-profile-id");
    window.localStorage.setItem("copilot-session-id", sessionId);

    if (!existingProfileId) {
      return;
    }

    void fetch(`/api/profile/${existingProfileId}`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Unable to restore the saved profile.");
        }

        return (await response.json()) as StudentProfile;
      })
      .then((profile) => {
        setSavedProfile(profile);
        setProfileDraft({
          profileId: profile.id,
          graduationYear: profile.graduationYear,
          state: profile.state,
          testingStatus: profile.testingStatus,
          applicationRoundTargets: profile.applicationRoundTargets,
          intendedColleges: profile.intendedColleges.join(", "),
          budgetSensitivity: profile.budgetSensitivity ?? "medium",
          firstGeneration: profile.firstGeneration ?? false,
        });
      })
      .catch(() => {
        window.localStorage.removeItem("copilot-profile-id");
      });
  }, [sessionId]);

  const readinessCopy = !savedProfile
    ? "Anonymous session active. Save a profile to unlock a verified checklist."
    : `Profile saved for ${savedProfile.state} • class of ${savedProfile.graduationYear}`;

  function updateRound(round: StudentProfile["applicationRoundTargets"][number]) {
    setProfileDraft((current) => {
      const hasRound = current.applicationRoundTargets.includes(round);

      return {
        ...current,
        applicationRoundTargets: hasRound
          ? current.applicationRoundTargets.filter((entry) => entry !== round)
          : [...current.applicationRoundTargets, round],
      };
    });
  }

  function submitProfile() {
    setBusyLabel("Saving profile");
    setError(null);

    startTransition(() => {
      void fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId: profileDraft.profileId,
          sessionId,
          graduationYear: profileDraft.graduationYear,
          state: profileDraft.state,
          testingStatus: profileDraft.testingStatus,
          applicationRoundTargets: profileDraft.applicationRoundTargets,
          intendedColleges: profileDraft.intendedColleges
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean),
          budgetSensitivity: profileDraft.budgetSensitivity,
          firstGeneration: profileDraft.firstGeneration,
        }),
      })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error("Profile save failed.");
          }

          return (await response.json()) as StudentProfile;
        })
        .then((profile) => {
          setSavedProfile(profile);
          window.localStorage.setItem("copilot-session-id", sessionId);
          window.localStorage.setItem("copilot-profile-id", profile.id);
          setProfileDraft((current) => ({ ...current, profileId: profile.id }));
        })
        .catch((saveError) => {
          setError(saveError instanceof Error ? saveError.message : "Profile save failed.");
        })
        .finally(() => setBusyLabel(null));
    });
  }

  function askQuestion() {
    setBusyLabel("Verifying answer");
    setError(null);

    startTransition(() => {
      void fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          profileId: savedProfile?.id,
          message: question,
          selectedTopic: selectedTopic || undefined,
        }),
      })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error("Chat request failed.");
          }

          return (await response.json()) as AnswerDecision;
        })
        .then((decision) => {
          setAnswer(decision);
        })
        .catch((chatError) => {
          setError(chatError instanceof Error ? chatError.message : "Chat request failed.");
        })
        .finally(() => setBusyLabel(null));
    });
  }

  function createChecklist() {
    if (!savedProfile) {
      setError("Save a student profile first so the checklist can stay specific.");
      return;
    }

    setBusyLabel("Generating checklist");
    setError(null);

    startTransition(() => {
      void fetch("/api/checklist/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: savedProfile.id }),
      })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error("Checklist generation failed.");
          }

          return (await response.json()) as Checklist;
        })
        .then((nextChecklist) => {
          setChecklist(nextChecklist);
        })
        .catch((checklistError) => {
          setError(
            checklistError instanceof Error
              ? checklistError.message
              : "Checklist generation failed.",
          );
        })
        .finally(() => setBusyLabel(null));
    });
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
      <section className="card-shadow fine-grid relative overflow-hidden rounded-[2rem] border border-line bg-paper px-6 py-8 sm:px-10">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-teal/30 to-transparent" />
        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.85fr]">
          <div className="space-y-5">
            <p className="inline-flex items-center rounded-full border border-line bg-white/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.28em] text-teal-deep">
              Verified Scope Only
            </p>
            <div className="space-y-3">
              <h1 className="max-w-3xl font-serif text-4xl leading-tight text-foreground sm:text-5xl">
                College-process guidance that would rather refuse than guess.
              </h1>
              <p className="max-w-2xl text-base leading-8 text-ink-soft sm:text-lg">
                This demo uses only seeded official-source evidence from Common App, Federal
                Student Aid, CSS Profile, SAT Suite, and ACT. Every supported answer is claim-bound
                to citations and every unsupported ask is refused on purpose.
              </p>
            </div>
          </div>
          <div className="rounded-[1.5rem] border border-line bg-white/75 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-deep">
                  Accuracy Dashboard
                </p>
                <p className="mt-2 font-serif text-3xl text-foreground">
                  {initialAdmin.sourceCount} source families
                </p>
              </div>
              <Link
                href="/admin"
                className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-foreground transition hover:border-teal hover:text-teal"
              >
                Open admin
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 text-sm text-ink-soft">
              <Stat label="Tracked pages" value={String(initialAdmin.pageCount)} />
              <Stat label="Volatile pages" value={String(initialAdmin.volatilePageCount)} />
              <Stat label="Stale pages" value={String(initialAdmin.stalePageCount)} />
              <Stat label="Last verification" value={formatDate(initialAdmin.latestVerificationAt)} />
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.25fr_0.9fr]">
        <div className="card-shadow rounded-[1.75rem] border border-line bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-deep">
                Guided profile
              </p>
              <p className="mt-1 text-sm text-ink-soft">{readinessCopy}</p>
            </div>
            <span className="status-pill rounded-full px-3 py-1 text-xs font-semibold text-teal-deep">
              V1
            </span>
          </div>

          <div className="mt-5 space-y-4">
            <Field label="Graduation year">
              <input
                className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none transition focus:border-teal"
                type="number"
                value={profileDraft.graduationYear}
                onChange={(event) =>
                  setProfileDraft((current) => ({
                    ...current,
                    graduationYear: Number(event.target.value),
                  }))
                }
              />
            </Field>
            <Field label="State of residence">
              <input
                className="w-full rounded-2xl border border-line bg-white px-4 py-3 uppercase outline-none transition focus:border-teal"
                value={profileDraft.state}
                maxLength={2}
                onChange={(event) =>
                  setProfileDraft((current) => ({
                    ...current,
                    state: event.target.value.toUpperCase(),
                  }))
                }
              />
            </Field>
            <Field label="Testing status">
              <select
                className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none transition focus:border-teal"
                value={profileDraft.testingStatus}
                onChange={(event) =>
                  setProfileDraft((current) => ({
                    ...current,
                    testingStatus: event.target.value as StudentProfile["testingStatus"],
                  }))
                }
              >
                <option value="planning">Planning to test</option>
                <option value="registered">Registered</option>
                <option value="completed">Completed</option>
                <option value="test_optional">Test optional</option>
              </select>
            </Field>
            <Field label="Application rounds">
              <div className="flex flex-wrap gap-2">
                {[
                  { value: "early_action", label: "Early action" },
                  { value: "early_decision", label: "Early decision" },
                  { value: "regular_decision", label: "Regular decision" },
                ].map((option) => {
                  const active = profileDraft.applicationRoundTargets.includes(
                    option.value as StudentProfile["applicationRoundTargets"][number],
                  );

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        updateRound(
                          option.value as StudentProfile["applicationRoundTargets"][number],
                        )
                      }
                      className={classNames(
                        "rounded-full border px-3 py-2 text-sm font-medium transition",
                        active
                          ? "border-teal bg-mist text-teal-deep"
                          : "border-line bg-white text-foreground hover:border-teal/60",
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </Field>
            <Field label="Intended colleges (stored only for future scope)">
              <input
                className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none transition focus:border-teal"
                placeholder="UIUC, Purdue, Wisconsin"
                value={profileDraft.intendedColleges}
                onChange={(event) =>
                  setProfileDraft((current) => ({
                    ...current,
                    intendedColleges: event.target.value,
                  }))
                }
              />
            </Field>
            <button
              type="button"
              onClick={submitProfile}
              className="w-full rounded-2xl bg-teal px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-deep"
            >
              Save verified profile
            </button>
          </div>
        </div>

        <div className="card-shadow rounded-[1.75rem] border border-line bg-card p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-deep">
                Accuracy-first chat
              </p>
              <h2 className="mt-1 font-serif text-3xl text-foreground">Evidence pack in, answer out</h2>
            </div>
            <span
              className="status-pill rounded-full px-3 py-1 text-xs font-semibold text-teal-deep"
              data-status={answer?.status ?? "supported"}
            >
              {answer?.status?.replace("_", " ") ?? "Awaiting question"}
            </span>
          </div>

          <div className="mt-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
              <textarea
                className="min-h-36 rounded-[1.5rem] border border-line bg-white px-4 py-4 outline-none transition focus:border-teal"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
              />
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-foreground">
                  Topic filter
                  <select
                    className="mt-2 w-full rounded-2xl border border-line bg-white px-4 py-3 text-sm outline-none transition focus:border-teal"
                    value={selectedTopic}
                    onChange={(event) => setSelectedTopic(event.target.value as Topic | "")}
                  >
                    {topicOptions.map((option) => (
                      <option key={option.label} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={askQuestion}
                  className="w-full rounded-2xl bg-foreground px-4 py-3 text-sm font-semibold text-paper transition hover:opacity-90"
                >
                  Ask verified copilot
                </button>
                <p className="text-xs leading-6 text-ink-soft">
                  Unsupported prompts like admissions odds, school-specific requirements, or visa
                  advice will be refused.
                </p>
              </div>
            </div>

            {busyLabel ? (
              <div className="rounded-[1.25rem] border border-line bg-white/80 px-4 py-3 text-sm text-ink-soft">
                {busyLabel}...
              </div>
            ) : null}

            {error ? (
              <div className="rounded-[1.25rem] border border-rust/20 bg-rust/10 px-4 py-3 text-sm text-foreground">
                {error}
              </div>
            ) : null}

            {answer ? (
              <div className="space-y-4 rounded-[1.5rem] border border-line bg-white/85 p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.22em] text-teal-deep">
                  <span>Status</span>
                  <span className="rounded-full border border-line px-2 py-1 text-[11px] tracking-[0.18em]">
                    {answer.scopeTag.replaceAll("_", " ")}
                  </span>
                </div>
                <div className="prose-answer whitespace-pre-wrap text-sm leading-7 text-foreground">
                  {answer.answerMarkdown}
                </div>
                <div className="rounded-[1.25rem] bg-mist px-4 py-3 text-sm text-ink-soft">
                  Last verified: {formatDate(answer.lastVerifiedAt)}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {answer.citations.map((citation, index) => (
                    <a
                      key={citation.id}
                      href={citation.url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-[1.25rem] border border-line bg-paper px-4 py-4 transition hover:border-teal/50"
                    >
                      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-teal-deep">
                        Source {index + 1}
                      </p>
                      <p className="mt-2 text-sm font-semibold text-foreground">{citation.title}</p>
                      <p className="mt-2 text-sm leading-6 text-ink-soft">{citation.snippet}</p>
                    </a>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-[1.5rem] border border-dashed border-line bg-white/60 px-4 py-10 text-center text-sm leading-7 text-ink-soft">
                Ask a FAFSA, CSS Profile, Common App, SAT, or ACT question to see the evidence-pack
                pipeline in action.
              </div>
            )}
          </div>
        </div>

        <div className="card-shadow rounded-[1.75rem] border border-line bg-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-deep">
                Verified checklist
              </p>
              <h2 className="mt-1 font-serif text-3xl text-foreground">Month-by-month, not vibes</h2>
            </div>
            <button
              type="button"
              onClick={createChecklist}
              className="rounded-full border border-line px-4 py-2 text-sm font-semibold transition hover:border-teal hover:text-teal"
            >
              Generate
            </button>
          </div>

          <div className="mt-5 space-y-3">
            {checklist ? (
              checklist.items.map((item) => (
                <div key={item.id} className="rounded-[1.25rem] border border-line bg-white/80 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-teal-deep">
                    {item.bucket}
                  </p>
                  <p className="mt-2 text-base font-semibold text-foreground">{item.title}</p>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">{item.description}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.citations.map((citation) => (
                      <a
                        key={citation.id}
                        href={citation.url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full border border-line px-3 py-1 text-xs font-medium text-foreground transition hover:border-teal hover:text-teal"
                      >
                        {citation.label}
                      </a>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-[1.5rem] border border-dashed border-line bg-white/60 px-4 py-10 text-sm leading-7 text-ink-soft">
                Save a student profile, then generate a checklist tied to the verified evidence
                library.
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold text-foreground">
      {label}
      <div className="mt-2">{children}</div>
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.1rem] border border-line bg-paper px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-soft">{label}</p>
      <p className="mt-2 text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}
