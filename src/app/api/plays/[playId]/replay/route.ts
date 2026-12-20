import type { NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { getReplayForUser } from "@/lib/server/plays";
import { json, jsonError } from "@/lib/server/http";
import { uuidSchema } from "@/lib/validation";

/** Returns the result and move history to the player or the game master only. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ playId: string }> }) {
  const user = await getUser();
  if (!user) return jsonError("Please log in.", 401);

  const { playId } = await params;
  if (!uuidSchema.safeParse(playId).success) return jsonError("Not found.", 404);

  const replay = await getReplayForUser(playId, user.id);
  if (!replay) return jsonError("Not found.", 404);
  return json(replay);
}
