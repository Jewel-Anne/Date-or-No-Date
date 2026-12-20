import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My games" };

export default async function DashboardPage() {
  await requireUser("/dashboard");
  const supabase = await createClient();
  const { data: games } = await supabase
    .from("games")
    .select("id, title, assignment_mode, updated_at, plays(count)")
    .order("updated_at", { ascending: false });

  return (
    <main className="page space-y-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl">My games</h1>
        <Link href="/games/new" className="btn-primary">New game</Link>
      </div>

      {!games?.length ? (
        <div className="card p-10 text-center text-cream/60">
          <p>No games yet. Create one and fill it with your favourite date ideas.</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {games.map((game) => {
            const plays = (game.plays as unknown as { count: number }[])[0]?.count ?? 0;
            return (
              <li key={game.id} className="card flex flex-col gap-4 p-6">
                <div>
                  <h2 className="font-display text-2xl">{game.title}</h2>
                  <p className="text-sm text-cream/50">
                    {game.assignment_mode === "random" ? "Shuffled envelopes" : "Placed envelopes"} ·{" "}
                    {plays} {plays === 1 ? "play" : "plays"}
                  </p>
                </div>
                <div className="mt-auto flex gap-3">
                  <Link href={`/games/${game.id}/edit`} className="btn-ghost">Edit & share</Link>
                  <Link href={`/games/${game.id}/results`} className="btn-ghost">Results</Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
