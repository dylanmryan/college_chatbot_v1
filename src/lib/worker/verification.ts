import { getSourcePages } from "@/lib/knowledge";
import { SourcePage } from "@/lib/types";
import { DEMO_NOW } from "@/lib/time";

export async function verifyVolatilePage(pageId: string): Promise<SourcePage> {
  const page = getSourcePages().find((entry) => entry.id === pageId);

  if (!page) {
    throw new Error(`Unknown page: ${pageId}`);
  }

  return {
    ...page,
    lastVerifiedAt: DEMO_NOW,
    status: "healthy",
  };
}
