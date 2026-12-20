import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteGame } from "@/app/actions/games";
import { CopyLink } from "@/components/CopyLink";
import { GameEditor } from "@/components/GameEditor";
import { requireUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { getOwnedGame } from "@/lib/server/games";

export const metadata: Metadata = { title: "Edit game" };

export default async function EditGamePage({
  params,
  searchParams,
}: {
  params: Promise<{ gameId: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { gameId } = await params;
  const { saved } = await searchParams;
  await requireUser(`/games/${gameId}/edit`);

  const game = await getOwnedGame(gameId);
  if (!game) notFound();

  return (
    <main className="page max-w-4xl space-y-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl">Edit game</h1>
        <Link href={`/games/${game.id}/results`} className="btn-ghost">See who played</Link>
      </div>

      <section className="card space-y-3 p-6">
        {saved && <p role="status" className="text-gold">Saved! Send this link to your partner.</p>}
        <h2 className="font-display text-xl">Share link</h2>
        <CopyLink url={`${env.siteUrl()}/play/${game.id}`} />
        <p className="text-xs text-cream/50">
          Players must log in, and each account can play only once. Changes you make here apply to future
          plays; finished plays keep their results.
        </p>
      </section>

      <GameEditor game={game} />

      <form action={deleteGame} className="flex justify-end">
        <input type="hidden" name="gameId" value={game.id} />
        <button className="text-sm text-cream/50 hover:text-rose">Delete this game and all its results</button>
      </form>
    </main>
  );
}
