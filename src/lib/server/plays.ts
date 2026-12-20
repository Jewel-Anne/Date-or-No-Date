import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Game, Play, PublicGame, ReplayData } from "@/lib/types";

const PLAY_COLUMNS =
  "id, game_id, player_id, status, chosen_number, eliminated, final_pair, swapped, final_number, result_idea, other_idea, events, step, started_at, finished_at";

async function displayName(userId: string): Promise<string> {
  const { data } = await createAdminClient()
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();
  return data?.display_name ?? "Someone special";
}

/** Fetches a game's player-safe details. Ideas are never selected. */
export async function getPublicGame(gameId: string): Promise<(PublicGame & { ownerId: string }) | null> {
  const { data } = await createAdminClient()
    .from("games")
    .select("id, owner_id, title, message, choose_seconds, swap_seconds")
    .eq("id", gameId)
    .maybeSingle();
  if (!data) return null;

  return {
    id: data.id,
    ownerId: data.owner_id,
    title: data.title,
    message: data.message,
    chooseSeconds: data.choose_seconds,
    swapSeconds: data.swap_seconds,
    hostName: await displayName(data.owner_id),
  };
}

export async function getGameForPlay(gameId: string) {
  const { data } = await createAdminClient()
    .from("games")
    .select("id, owner_id, ideas, assignment_mode")
    .eq("id", gameId)
    .maybeSingle();
  return data as Pick<Game, "id" | "owner_id" | "ideas" | "assignment_mode"> | null;
}

export async function findPlay(gameId: string, playerId: string): Promise<Play | null> {
  const { data } = await createAdminClient()
    .from("plays")
    .select(PLAY_COLUMNS)
    .eq("game_id", gameId)
    .eq("player_id", playerId)
    .maybeSingle();
  return (data as Play | null) ?? null;
}

export async function getPlay(playId: string): Promise<Play | null> {
  const { data } = await createAdminClient()
    .from("plays")
    .select(PLAY_COLUMNS)
    .eq("id", playId)
    .maybeSingle();
  return (data as Play | null) ?? null;
}

/** Creates a play and its secret envelope layout. Returns the existing play on a race. */
export async function createPlay(gameId: string, playerId: string, layout: string[]): Promise<Play> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("plays")
    .insert({ game_id: gameId, player_id: playerId })
    .select(PLAY_COLUMNS)
    .single();

  if (error) {
    // Unique violation: the player already has a play for this game.
    if (error.code === "23505") {
      const existing = await findPlay(gameId, playerId);
      if (existing) return existing;
    }
    throw error;
  }

  const { error: secretError } = await admin
    .from("play_secrets")
    .insert({ play_id: data.id, layout });
  if (secretError) {
    await admin.from("plays").delete().eq("id", data.id);
    throw secretError;
  }
  return data as Play;
}

export async function getLayout(playId: string): Promise<string[] | null> {
  const { data } = await createAdminClient()
    .from("play_secrets")
    .select("layout")
    .eq("play_id", playId)
    .maybeSingle();
  return data?.layout ?? null;
}

/** Saves a patch only if nobody else advanced the play in the meantime. */
export async function savePlay(play: Play, patch: Partial<Play>): Promise<Play | null> {
  const { data } = await createAdminClient()
    .from("plays")
    .update({ ...patch, step: play.step + 1 })
    .eq("id", play.id)
    .eq("step", play.step)
    .select(PLAY_COLUMNS)
    .maybeSingle();
  return (data as Play | null) ?? null;
}

/**
 * Returns replay data if the user is the player or the game's owner.
 * Returns null otherwise, so callers cannot tell a missing play from a forbidden one.
 */
export async function getReplayForUser(playId: string, userId: string): Promise<ReplayData | null> {
  const play = await getPlay(playId);
  if (!play) return null;

  const game = await getPublicGame(play.game_id);
  if (!game) return null;
  if (play.player_id !== userId && game.ownerId !== userId) return null;

  return {
    gameTitle: game.title,
    hostName: game.hostName,
    playerName: await displayName(play.player_id),
    startedAt: play.started_at,
    finishedAt: play.finished_at,
    events: play.events,
    result:
      play.status === "finished"
        ? {
            idea: play.result_idea!,
            otherIdea: play.other_idea!,
            swapped: play.swapped!,
            finalNumber: play.final_number!,
          }
        : null,
  };
}
