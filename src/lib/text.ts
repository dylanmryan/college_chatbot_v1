const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "for",
  "from",
  "how",
  "i",
  "if",
  "in",
  "is",
  "it",
  "me",
  "my",
  "of",
  "on",
  "or",
  "the",
  "to",
  "what",
  "when",
  "with",
  "you",
]);

export function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

export function keywordScore(haystack: string[], needles: string[]): number {
  if (!needles.length) {
    return 0;
  }

  const lookup = new Set(haystack.map((keyword) => keyword.toLowerCase()));

  return needles.reduce((score, token) => {
    if (lookup.has(token)) {
      return score + 3;
    }

    for (const keyword of lookup) {
      if (keyword.includes(token) || token.includes(keyword)) {
        return score + 1;
      }
    }

    return score;
  }, 0);
}

export function hashString(input: string): string {
  let hash = 0;

  for (let index = 0; index < input.length; index += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(index);
    hash |= 0;
  }

  return `h${Math.abs(hash)}`;
}
