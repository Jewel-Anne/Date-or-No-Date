"use client";

import { useActionState, useState } from "react";
import { saveGame, type GameFormState } from "@/app/actions/games";
import { ENVELOPE_NUMBERS, type AssignmentMode, type Game } from "@/lib/types";

const SUGGESTIONS = [
  "Candlelit dinner at home",
  "Sunset picnic in the park",
  "Stargazing with hot cocoa",
  "Cook a new cuisine together",
  "Movie marathon and blanket fort",
  "Dancing class for two",
  "Breakfast in bed",
  "Spontaneous day trip",
  "Wine and paint night",
  "Karaoke night out",
];

export function GameEditor({ game }: { game?: Game }) {
  const [state, formAction, pending] = useActionState<GameFormState, FormData>(saveGame, {});
  const [mode, setMode] = useState<AssignmentMode>(game?.assignment_mode ?? "fixed");
  const [ideas, setIdeas] = useState<string[]>(game?.ideas ?? Array(10).fill(""));

  return (
    <form action={formAction} className="space-y-8">
      {game && <input type="hidden" name="gameId" value={game.id} />}

      <section className="card grid gap-5 p-6 md:grid-cols-2">
        <label className="field md:col-span-2">
          <span>Game title</span>
          <input name="title" required maxLength={80} defaultValue={game?.title ?? "Our next date"} />
        </label>
        <label className="field md:col-span-2">
          <span>A note for your partner (optional)</span>
          <textarea name="message" rows={2} maxLength={280} defaultValue={game?.message ?? ""}
            placeholder="Pick wisely, my love…" />
        </label>
        <label className="field">
          <span>Seconds to choose each envelope</span>
          <input name="chooseSeconds" type="number" min={3} max={120} required
            defaultValue={game?.choose_seconds ?? 10} />
        </label>
        <label className="field">
          <span>Seconds to decide: keep or swap</span>
          <input name="swapSeconds" type="number" min={5} max={300} required
            defaultValue={game?.swap_seconds ?? 30} />
        </label>
      </section>

      <section className="card space-y-5 p-6">
        <fieldset className="space-y-3">
          <legend className="font-display text-xl">How should the ideas be placed?</legend>
          <input type="hidden" name="assignmentMode" value={mode} />
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["fixed", "I'll place them", "Each idea goes into the envelope number you choose."],
                ["random", "Surprise me too", "Ideas are shuffled for every play. Even you won't know where they are."],
              ] as const
            ).map(([value, label, hint]) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                aria-pressed={mode === value}
                className={`rounded-xl border p-4 text-left transition ${
                  mode === value ? "border-rose bg-crimson/15" : "border-cream/15 hover:border-cream/40"
                }`}
              >
                <span className="font-semibold">{label}</span>
                <span className="mt-1 block text-sm text-cream/60">{hint}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl">Date ideas</h2>
          <button
            type="button"
            className="text-sm text-rose hover:underline"
            onClick={() => setIdeas((prev) => prev.map((v, i) => v || SUGGESTIONS[i]))}
          >
            Fill empty with suggestions
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {ENVELOPE_NUMBERS.map((n, i) => (
            <label key={n} className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-crimson font-display font-bold">
                {mode === "fixed" ? n : "?"}
              </span>
              <input
                name={`idea-${n}`}
                required
                maxLength={140}
                value={ideas[i]}
                onChange={(e) => setIdeas((prev) => prev.map((v, j) => (j === i ? e.target.value : v)))}
                placeholder={mode === "fixed" ? `Envelope ${n}` : `Idea ${n}`}
                aria-label={mode === "fixed" ? `Date idea for envelope ${n}` : `Date idea ${n}`}
                className="w-full rounded-xl border border-cream/15 bg-ink/70 px-4 py-2.5 outline-none focus:border-rose focus:ring-2 focus:ring-rose/30"
              />
            </label>
          ))}
        </div>
      </section>

      {state.error && <p role="alert" className="text-rose">{state.error}</p>}
      <div className="flex justify-end">
        <button className="btn-primary" disabled={pending}>
          {pending ? "Saving…" : game ? "Save changes" : "Save and get link"}
        </button>
      </div>
    </form>
  );
}
