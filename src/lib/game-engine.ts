import { randomInt } from "node:crypto";
import { ENVELOPE_COUNT, ENVELOPE_NUMBERS, type GameEvent, type Play, type PlayerView } from "@/lib/types";
import type { PlayAction } from "@/lib/validation";

/** Fisher-Yates shuffle using a cryptographically secure RNG. */
export function secureShuffle<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildLayout(ideas: string[], mode: "fixed" | "random"): string[] {
  return mode === "random" ? secureShuffle(ideas) : [...ideas];
}

export class GameRuleError extends Error {}

/** Envelopes still sealed and not held by the player. */
export function remainingOthers(play: Pick<Play, "chosen_number" | "eliminated">): number[] {
  return ENVELOPE_NUMBERS.filter(
    (n) => n !== play.chosen_number && !play.eliminated.includes(n),
  );
}

type PlayPatch = Partial<Omit<Play, "id" | "game_id" | "player_id" | "started_at" | "step">>;

/**
 * Applies one player action to a play and returns the database patch.
 * Pure apart from the RNG used to order the final pair, which keeps the
 * envelope numbers hidden when the last two ideas are revealed.
 */
export function applyAction(
  play: Play,
  layout: string[],
  action: PlayAction,
  elapsedMs: number,
): PlayPatch {
  const t = Math.max(0, Math.round(elapsedMs));
  const events: GameEvent[] = [...play.events];

  switch (action.type) {
    case "choose": {
      if (play.status !== "choosing") throw new GameRuleError("You already chose an envelope.");
      events.push({ t, type: "choose", number: action.number, auto: action.auto });
      return { status: "eliminating", chosen_number: action.number, events };
    }

    case "eliminate": {
      if (play.status !== "eliminating") throw new GameRuleError("It is not time to open envelopes.");
      const others = remainingOthers(play);
      if (!others.includes(action.number)) throw new GameRuleError("That envelope cannot be opened.");

      const idea = layout[action.number - 1];
      const eliminated = [...play.eliminated, action.number];
      events.push({ t, type: "eliminate", number: action.number, idea, auto: action.auto });

      // Down to the player's envelope and one other: reveal both ideas, unlabeled.
      if (eliminated.length === ENVELOPE_COUNT - 2) {
        const last = remainingOthers({ chosen_number: play.chosen_number, eliminated })[0];
        const pair = secureShuffle([layout[play.chosen_number! - 1], layout[last - 1]]) as [string, string];
        events.push({ t, type: "offer", pair });
        return { status: "deciding", eliminated, final_pair: pair, events };
      }
      return { eliminated, events };
    }

    case "decide": {
      if (play.status !== "deciding") throw new GameRuleError("It is not time to decide.");
      const other = remainingOthers(play)[0];
      const finalNumber = action.swap ? other : play.chosen_number!;
      const otherNumber = action.swap ? play.chosen_number! : other;
      const idea = layout[finalNumber - 1];
      events.push({ t, type: "decide", swapped: action.swap, finalNumber, idea, auto: action.auto });
      return {
        status: "finished",
        swapped: action.swap,
        final_number: finalNumber,
        result_idea: idea,
        other_idea: layout[otherNumber - 1],
        finished_at: new Date().toISOString(),
        events,
      };
    }
  }
}

/** Converts a stored play into what the player is allowed to see. */
export function toPlayerView(play: Play): PlayerView {
  const eliminated = play.events
    .filter((e): e is Extract<GameEvent, { type: "eliminate" }> => e.type === "eliminate")
    .map((e) => ({ number: e.number, idea: e.idea }));

  return {
    playId: play.id,
    status: play.status,
    chosenNumber: play.chosen_number,
    eliminated,
    finalPair: (play.final_pair as [string, string] | null) ?? null,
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
