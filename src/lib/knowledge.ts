import {
  Citation,
  Chunk,
  EvidenceItem,
  PageSnapshot,
  SourcePage,
  SourceRegistryEntry,
  VerifiedFact,
} from "@/lib/types";
import { chunks, citations, facts, pages, snapshots, sourceRegistry } from "@/lib/data/seed";
import { hoursBetween, DEMO_NOW } from "@/lib/time";

function citationByEvidenceId(evidenceId: string): Citation {
  const citation = citations.find((entry) => entry.evidenceId === evidenceId);

  if (!citation) {
    throw new Error(`Missing citation for evidence ${evidenceId}`);
  }

  return citation;
}

export function getSourceRegistry(): SourceRegistryEntry[] {
  return sourceRegistry;
}

export function getSourcePages(): SourcePage[] {
  return pages;
}

export function getPageSnapshots(): PageSnapshot[] {
  return snapshots;
}

export function getFacts(): VerifiedFact[] {
  return facts;
}

export function getChunks(): Chunk[] {
  return chunks;
}

export function findPage(pageId: string): SourcePage | undefined {
  return pages.find((page) => page.id === pageId);
}

export function isPageStale(page: SourcePage, nowIso = DEMO_NOW): boolean {
  return hoursBetween(nowIso, page.lastVerifiedAt) > page.freshnessSlaHours;
}

export function buildEvidenceItems(): EvidenceItem[] {
  const factItems = facts.map((fact) => {
    const page = findPage(fact.pageId);

    if (!page) {
      throw new Error(`Unknown page: ${fact.pageId}`);
    }

    return {
      id: fact.id,
      kind: "fact" as const,
      topic: fact.topic,
      text: fact.value,
      claimText: fact.claimText,
      keywords: fact.keywords,
      citation: citationByEvidenceId(fact.id),
      sourcePageId: page.id,
      sourceId: page.sourceId,
      volatility: page.volatility,
    };
  });

  const chunkItems = chunks.map((chunk) => {
    const page = findPage(chunk.pageId);

    if (!page) {
      throw new Error(`Unknown page: ${chunk.pageId}`);
    }

    return {
      id: chunk.id,
      kind: "chunk" as const,
      topic: chunk.topic,
      text: chunk.content,
      claimText: chunk.claimText,
      keywords: chunk.keywords,
      citation: citationByEvidenceId(chunk.id),
      sourcePageId: page.id,
      sourceId: page.sourceId,
      volatility: page.volatility,
    };
  });

  return [...factItems, ...chunkItems];
}

export function latestVerificationTimestamp(): string | undefined {
  return pages
    .map((page) => page.lastVerifiedAt)
    .sort((left, right) => right.localeCompare(left))[0];
}
