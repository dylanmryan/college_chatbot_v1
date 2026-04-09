import { VerifiedFact } from "@/lib/types";

function stripTags(input: string): string {
  return input.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function matchRows(html: string): string[][] {
  const rowMatches = html.match(/<tr>[\s\S]*?<\/tr>/g) ?? [];

  return rowMatches.slice(1).map((row) => {
    const cells = row.match(/<t[dh]>[\s\S]*?<\/t[dh]>/g) ?? [];
    return cells.map((cell) => stripTags(cell));
  });
}

export function parseSatDatesHtml(html: string): VerifiedFact[] {
  return matchRows(html)
    .filter((cells) => cells.length >= 3)
    .map((cells, index) => ({
      id: `sat-row-${index + 1}`,
      pageId: "sat-dates",
      snapshotId: "sat-dates-snapshot",
      topic: "testing",
      factType: "sat_test_date",
      label: cells[0],
      value: `${cells[0]} | registration ${cells[1]} | late registration ${cells[2]}`,
      claimText: `College Board lists ${cells[0]} with registration due ${cells[1]} and late registration through ${cells[2]}.`,
      keywords: ["sat", "registration", "deadline", ...cells.join(" ").toLowerCase().split(/\s+/)],
      parserConfidence: 0.94,
      invalidated: false,
    }));
}

export function parseActDatesHtml(html: string): VerifiedFact[] {
  return matchRows(html)
    .filter((cells) => cells.length >= 3)
    .map((cells, index) => ({
      id: `act-row-${index + 1}`,
      pageId: "act-dates",
      snapshotId: "act-dates-snapshot",
      topic: "testing",
      factType: "act_test_date",
      label: cells[0],
      value: `${cells[0]} | regular registration ${cells[1]} | late registration ${cells[2]}`,
      claimText: `ACT lists ${cells[0]} with regular registration due ${cells[1]} and late registration through ${cells[2]}.`,
      keywords: ["act", "registration", "deadline", ...cells.join(" ").toLowerCase().split(/\s+/)],
      parserConfidence: 0.94,
      invalidated: false,
    }));
}
