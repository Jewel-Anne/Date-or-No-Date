"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ENVELOPE_COUNT } from "@/lib/types";
import { gameSchema, uuidSchema } from "@/lib/validation";

export interface GameFormState {
  error?: string;
}

function readForm(formData: FormData) {
  return gameSchema.safeParse({
    title: formData.get("title"),
    message: formData.get("message") ?? undefined,
    assignmentMode: formData.get("assignmentMode"),
    chooseSeconds: formData.get("chooseSeconds"),
    swapSeconds: formData.get("swapSeconds"),
    ideas: Array.from({ length: ENVELOPE_COUNT }, (_, i) => formData.get(`idea-${i + 1}`) ?? ""),
  });
}

/** Creates a game, or updates it when `gameId` is present. RLS enforces ownership. */
export async function saveGame(_prev: GameFormState, formData: FormData): Promise<GameFormState> {
  const user = await getUser();
  if (!user) return { error: "Your session expired. Please log in again." };

  const parsed = readForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const row = {
    title: parsed.data.title,
    message: parsed.data.message,
    ideas: parsed.data.ideas,
    assignment_mode: parsed.data.assignmentMode,
    choose_seconds: parsed.data.chooseSeconds,
    swap_seconds: parsed.data.swapSeconds,
  };

  const supabase = await createClient();
  const rawId = formData.get("gameId");
  let gameId: string;

  if (rawId) {
    const id = uuidSchema.safeParse(rawId);
    if (!id.success) return { error: "Game not found." };
    const { data, error } = await supabase.from("games").update(row).eq("id", id.data).select("id").maybeSingle();
    if (error || !data) return { error: "Could not save this game." };
    gameId = data.id;
  } else {
    const { data, error } = await supabase
      .from("games")
      .insert({ ...row, owner_id: user.id })
      .select("id")
      .single();
    if (error || !data) return { error: "Could not create the game. Please try again." };
    gameId = data.id;
  }

  revalidatePath("/dashboard");
  redirect(`/games/${gameId}/edit?saved=1`);
}

export async function deleteGame(formData: FormData) {
  const id = uuidSchema.safeParse(formData.get("gameId"));
  if (!id.success) return;

  const supabase = await createClient();
  await supabase.from("games").delete().eq("id", id.data);
  revalidatePath("/dashboard");
  redirect("/dashboard");
}
