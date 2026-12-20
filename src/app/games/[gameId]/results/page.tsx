import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResultDownloads } from "@/components/ResultDownloads";
import { requireUser } from "@/lib/auth";
import { getOwnedGame } from "@/lib/server/games";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Results" };

const STATUS_LABEL = {
  choosing: "Just started",
  eliminating: "Opening envelopes",
  deciding: "Deciding: keep or swap",
  finished: "Finished",
} as const;

export default async function ResultsPage({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params;
  await requireUser(`/games/${gameId}/results`);

  const game = await getOwnedGame(gameId);
  if (!game) notFound();

  const supabase = await createClient();
  const { data: plays } = await supabase
    .from("plays")
    .select("id, status, chosen_number, swapped, final_number, result_idea, started_at, finished_at, player:profiles(display_name, email)")
    .eq("game_id", game.id)
    .order("started_at", { ascending: false });

  return (
    <main className="page max-w-4xl space-y-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-cream/50">Results for</p>
          <h1 className="font-display text-4xl">{game.title}</h1>
        </div>
        <Link href={`/games/${game.id}/edit`} className="btn-ghost">Edit & share</Link>
      </div>

      {!plays?.length ? (
        <div className="card p-10 text-center text-cream/60">Nobody has played yet. Share your link!</div>
      ) : (
        <ul className="space-y-4">
          {plays.map((play) => {
            const player = play.player as unknown as { display_name: string; email: string } | null;
            return (
              <li key={play.id} className="card space-y-4 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl">{player?.display_name ?? "Unknown player"}</h2>
                    <p className="text-sm text-cream/50">{player?.email}</p>
                  </div>
                  <span className="rounded-full border border-crimson/40 px-3 py-1 text-xs text-cream/70">
                    {STATUS_LABEL[play.status as keyof typeof STATUS_LABEL]}
                  </span>
                </div>

                {play.status === "finished" ? (
                  <>
                    <p className="font-display text-2xl text-rose">{play.result_idea}</p>
                    <p className="text-sm text-cream/60">
                      Picked envelope {play.chosen_number},{" "}
                      {play.swapped ? `swapped to envelope ${play.final_number}` : "and kept it"} ·{" "}
                      {new Date(play.finished_at!).toLocaleString()}
                    </p>
                    <ResultDownloads playId={play.id} compact />
                  </>
                ) : (
                  <p className="text-sm text-cream/60">Started {new Date(play.started_at).toLocaleString()}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
