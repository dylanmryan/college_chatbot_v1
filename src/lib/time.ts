export const DEMO_NOW = "2026-04-08T17:00:00.000Z";

export function asDate(value: string): Date {
  return new Date(value);
}

export function formatDate(value?: string): string {
  if (!value) {
    return "Unavailable";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Chicago",
  }).format(asDate(value));
}

export function hoursBetween(nowIso: string, thenIso: string): number {
  return Math.abs(asDate(nowIso).getTime() - asDate(thenIso).getTime()) / 36e5;
}
