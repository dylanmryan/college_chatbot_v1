import { NextResponse } from "next/server";
import { getProfile } from "@/lib/storage";
import { runChatDecision } from "@/lib/chat-engine";
import { Topic } from "@/lib/types";

interface ChatRequestBody {
  profileId?: string;
  message?: string;
  selectedTopic?: Topic;
}

export async function POST(request: Request) {
  const body = (await request.json()) as ChatRequestBody;

  if (!body.message || !body.message.trim()) {
    return NextResponse.json(
      { error: "A message is required." },
      { status: 400 },
    );
  }

  const profile = body.profileId ? getProfile(body.profileId) : undefined;
  const decision = await runChatDecision({
    message: body.message.trim(),
    profile,
    selectedTopic: body.selectedTopic,
  });

  return NextResponse.json(decision);
}
