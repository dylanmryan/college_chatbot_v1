import { AnswerDecision, Checklist, StudentProfile } from "@/lib/types";

interface Store {
  profiles: Map<string, StudentProfile>;
  checklists: Map<string, Checklist>;
  answers: Map<string, AnswerDecision>;
}

declare global {
  var __collegeCopilotStore: Store | undefined;
}

function createStore(): Store {
  return {
    profiles: new Map(),
    checklists: new Map(),
    answers: new Map(),
  };
}

function getStore(): Store {
  if (!globalThis.__collegeCopilotStore) {
    globalThis.__collegeCopilotStore = createStore();
  }

  return globalThis.__collegeCopilotStore;
}

export function saveProfile(profile: StudentProfile): StudentProfile {
  getStore().profiles.set(profile.id, profile);
  return profile;
}

export function getProfile(profileId: string): StudentProfile | undefined {
  return getStore().profiles.get(profileId);
}

export function saveChecklist(checklist: Checklist): Checklist {
  getStore().checklists.set(checklist.id, checklist);
  return checklist;
}

export function getChecklist(checklistId: string): Checklist | undefined {
  return getStore().checklists.get(checklistId);
}

export function saveAnswer(answer: AnswerDecision): AnswerDecision {
  getStore().answers.set(answer.id, answer);
  return answer;
}
