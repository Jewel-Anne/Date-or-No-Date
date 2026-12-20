import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Game } from "@/lib/types";
import { uuidSchema } from "@/lib/validation";

/** Loads a game through RLS, so only its owner gets a result. */
export async function getOwnedGame(gameId: string): Promise<Game | null> {
  if (!uuidSchema.safeParse(gameId).success) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("games").select("*").eq("id", gameId).maybeSingle();
  return (data as Game | null) ?? null;
}
