import type { NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { applyAction, GameRuleError, toPlayerView } from "@/lib/game-engine";
import { getLayout, getPlay, savePlay } from "@/lib/server/plays";
import { isSameOrigin, json, jsonError } from "@/lib/server/http";
import { playActionSchema, uuidSchema } from "@/lib/validation";

/** Applies a single move (choose, eliminate, decide). All rules run on the server. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ playId: string }> }) {
  if (!isSameOrigin(request)) return jsonError("Forbidden.", 403);

  const user = await getUser();
  if (!user) return jsonError("Please log in to play.", 401);

  const { playId } = await params;
  if (!uuidSchema.safeParse(playId).success) return jsonError("Play not found.", 404);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request.", 400);
  }
  const parsed = playActionSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid move.", 400);

  const play = await getPlay(playId);
  if (!play || play.player_id !== user.id) return jsonError("Play not found.", 404);

  const layout = await getLayout(playId);
  if (!layout) return jsonError("Play not found.", 404);

  try {
    const elapsed = Date.now() - new Date(play.started_at).getTime();
    const patch = applyAction(play, layout, parsed.data, elapsed);
    const saved = await savePlay(play, patch);
    if (!saved) return jsonError("That move was already made. Refresh to continue.", 409);
    return json(toPlayerView(saved));
  } catch (error) {
    if (error instanceof GameRuleError) return jsonError(error.message, 409);
    throw error;
  }
}
