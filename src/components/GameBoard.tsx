"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CountdownRing, useCountdown } from "@/components/Countdown";
import { Envelope } from "@/components/Envelope";
import { HeartSeal } from "@/components/Logo";
import { ResultDownloads } from "@/components/ResultDownloads";
import { loadMutedPreference, saveMutedPreference, sound } from "@/lib/client/sound";
import { ENVELOPE_COUNT, ENVELOPE_NUMBERS, type PlayerView, type PublicGame } from "@/lib/types";

type Move = { type: "choose"; number: number } | { type: "eliminate"; number: number } | { type: "decide"; swap: boolean };

function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function GameBoard({ game }: { game: PublicGame }) {
  const [view, setView] = useState<PlayerView | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastOpened, setLastOpened] = useState<{ number: number; idea: string } | null>(null);
  // The mute button only renders after the game starts, so reading storage here is hydration-safe.
  const [muted, setMuted] = useState(() => typeof window !== "undefined" && loadMutedPreference());

  useEffect(() => {
    sound.setMuted(muted);
    return () => sound.stopMusic();
    // Apply the saved preference once on mount; toggleMute handles later changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    sound.setMuted(next);
    saveMutedPreference(next);
    if (!next && view && view.status !== "finished") sound.start();
  }

  const start = useCallback(async () => {
    // Audio must start inside the click handler, before any await.
    sound.start();
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/games/${game.id}/play`, { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Could not start the game.");
      if ((body as PlayerView).status === "finished") sound.stopMusic();
      setView(body);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start the game.");
    } finally {
      setPending(false);
    }
  }, [game.id]);

  const send = useCallback(
    async (move: Move, auto = false) => {
      if (!view || pending) return;
      setPending(true);
      setError(null);
      try {
        const res = await fetch(`/api/plays/${view.playId}/action`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...move, auto }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
        const next = body as PlayerView;
        if (move.type === "choose") sound.select();
        if (move.type === "eliminate") {
          setLastOpened(next.eliminated[next.eliminated.length - 1] ?? null);
          sound.open();
        }
        if (move.type === "decide") sound.win();
        setView(next);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      } finally {
        setPending(false);
      }
    },
    [view, pending],
  );

  const opened = useMemo(() => new Map(view?.eliminated.map((e) => [e.number, e.idea]) ?? []), [view]);
  const sealedOthers = ENVELOPE_NUMBERS.filter((n) => n !== view?.chosenNumber && !opened.has(n));

  const status = view?.status;
  const timed = status === "choosing" || status === "eliminating" || status === "deciding";
  const total = status === "deciding" ? game.swapSeconds : game.chooseSeconds;
  const resetKey = `${status}-${view?.eliminated.length ?? 0}`;

  const left = useCountdown(
    total,
    resetKey,
    () => {
      // Time's up: the game makes the move for the player.
      if (status === "choosing") void send({ type: "choose", number: randomItem(ENVELOPE_NUMBERS) }, true);
      else if (status === "eliminating") void send({ type: "eliminate", number: randomItem(sealedOthers) }, true);
      else if (status === "deciding") void send({ type: "decide", swap: false }, true);
    },
    !timed || pending,
  );

  useEffect(() => {
    sound.setMood(status === "deciding" ? "tense" : "calm");
  }, [status]);

  useEffect(() => {
    if (timed && !pending && left > 0 && left <= 3) sound.tick();
  }, [left, timed, pending]);

  const muteButton = view && view.status !== "finished" && (
    <button
      type="button"
      onClick={toggleMute}
      aria-pressed={muted}
      aria-label={muted ? "Unmute music" : "Mute music"}
      className="fixed bottom-5 right-5 z-10 flex h-12 w-12 items-center justify-center rounded-full border border-crimson/50 bg-night/90 text-xl shadow-lg shadow-black/50 backdrop-blur transition hover:border-rose"
    >
      <span aria-hidden="true">{muted ? "🔇" : "🎵"}</span>
    </button>
  );

  /* ----------------------------- Intro ----------------------------- */
  if (!view) {
    return (
      <main className="page max-w-2xl py-12">
        <div className="card space-y-6 p-8 text-center sm:p-12">
          <HeartSeal className="mx-auto h-14 w-14 text-scarlet" />
          <p className="font-script text-3xl text-rose">{game.hostName} sent you a love letter</p>
          <h1 className="font-display text-4xl">{game.title}</h1>
          {game.message && <p className="mx-auto max-w-md italic text-cream/70">“{game.message}”</p>}
          <ol className="mx-auto max-w-md space-y-2 text-left text-sm text-cream/70">
            <li>1. Pick one of ten envelopes. It&apos;s yours to keep… for now.</li>
            <li>2. Open the other envelopes one at a time. Each one you open is a date you won&apos;t get.</li>
            <li>3. When two are left, you&apos;ll see both dates, but not which one is yours. Keep or swap?</li>
          </ol>
          <p className="text-sm text-gold">
            You have {game.chooseSeconds}s for each pick and {game.swapSeconds}s for the final decision. You can only
            play once!
          </p>
          {error && <p role="alert" className="text-rose">{error}</p>}
          <button onClick={start} disabled={pending} className="btn-primary text-lg">
            {pending ? "Unsealing…" : "Let's play"}
          </button>
        </div>
      </main>
    );
  }

  /* ----------------------------- Finished ----------------------------- */
  if (view.status === "finished" && view.result) {
    return (
      <main className="page max-w-2xl py-12">
        <div className="card space-y-6 p-8 text-center sm:p-12">
          <HeartSeal className="mx-auto h-16 w-16 animate-float text-scarlet" />
          <p className="font-script text-5xl text-rose">It&apos;s a date!</p>
          <p className="font-display text-4xl leading-tight">{view.result.idea}</p>
          <p className="text-cream/60">
            {view.result.swapped
              ? `You swapped and won envelope ${view.result.finalNumber}.`
              : `You kept envelope ${view.result.finalNumber} till the end.`}{" "}
            The other envelope held: <span className="text-cream/80">{view.result.otherIdea}</span>.
          </p>
          <ResultDownloads playId={view.playId} />
        </div>
      </main>
    );
  }

  /* ----------------------------- Deciding ----------------------------- */
  if (view.status === "deciding" && view.finalPair) {
    return (
      <main className="page max-w-3xl space-y-8 py-12 text-center">
        {muteButton}
        <div className="flex flex-col items-center gap-3">
          <CountdownRing left={left} total={total} />
          <h1 className="font-display text-4xl">Two envelopes left</h1>
          <p className="text-cream/70">
            One of these dates is in your envelope (No. {view.chosenNumber}). The other is in the last sealed one.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {view.finalPair.map((idea, i) => (
            <div key={i} className="card flex min-h-40 flex-col items-center justify-center gap-2 p-6">
              <span className="font-display text-3xl text-rose">?</span>
              <p className="font-display text-2xl">{idea}</p>
            </div>
          ))}
        </div>
        {error && <p role="alert" className="text-rose">{error}</p>}
        <div className="flex flex-wrap justify-center gap-4">
          <button className="btn-primary text-lg" disabled={pending} onClick={() => send({ type: "decide", swap: false })}>
            Keep my envelope
          </button>
          <button className="btn-ghost text-lg" disabled={pending} onClick={() => send({ type: "decide", swap: true })}>
            Swap envelopes
          </button>
        </div>
        <p className="text-xs text-cream/40">If time runs out, you keep your envelope.</p>
      </main>
    );
  }

  /* ----------------------------- Board ----------------------------- */
  const choosing = view.status === "choosing";
  const toOpen = ENVELOPE_COUNT - 2 - view.eliminated.length;

  return (
    <main className="page max-w-5xl space-y-8 py-8">
      {muteButton}
      <div className="flex flex-col items-center gap-3 text-center">
        <CountdownRing left={left} total={total} />
        <h1 className="font-display text-3xl sm:text-4xl">
          {choosing ? "Choose your envelope" : `Open an envelope (${toOpen} to go)`}
        </h1>
        <p className="min-h-6 text-cream/70" aria-live="polite">
          {choosing
            ? "Trust your heart. If time runs out, one is picked for you."
            : lastOpened
              ? <>Envelope {lastOpened.number} held <span className="text-rose">{lastOpened.idea}</span>. Not this time!</>
              : `You're holding envelope ${view.chosenNumber}. Open the others one by one.`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {ENVELOPE_NUMBERS.map((n) => {
          const isChosen = n === view.chosenNumber;
          const isOpened = opened.has(n);
          return (
            <Envelope
              key={n}
              number={n}
              state={isOpened ? "opened" : isChosen ? "chosen" : "sealed"}
              idea={opened.get(n)}
              disabled={pending || isChosen}
              onSelect={() => send(choosing ? { type: "choose", number: n } : { type: "eliminate", number: n })}
            />
          );
        })}
      </div>
      {error && <p role="alert" className="text-center text-rose">{error}</p>}
    </main>
  );
}
