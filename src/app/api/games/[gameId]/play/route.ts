import type { NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { buildLayout, toPlayerView } from "@/lib/game-engine";
import { createPlay, findPlay, getGameForPlay } from "@/lib/server/plays";
import { isSameOrigin, json, jsonError } from "@/lib/server/http";
import { uuidSchema } from "@/lib/validation";

/** Starts the signed-in player's one and only play of a game, or resumes it. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ gameId: string }> }) {
  if (!isSameOrigin(request)) return jsonError("Forbidden.", 403);

  const user = await getUser();
  if (!user) return jsonError("Please log in to play.", 401);

  const { gameId } = await params;
  if (!uuidSchema.safeParse(gameId).success) return jsonError("Game not found.", 404);

  const game = await getGameForPlay(gameId);
  if (!game) return jsonError("Game not found.", 404);
  if (game.owner_id === user.id) {
    return jsonError("You made this game, so you already know what's inside. Send it to your partner!", 403);
  }

  const existing = await findPlay(gameId, user.id);
  const play = existing ?? (await createPlay(gameId, user.id, buildLayout(game.ideas, game.assignment_mode)));

  return json(toPlayerView(play));
}
