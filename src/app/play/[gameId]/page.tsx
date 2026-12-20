import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GameBoard } from "@/components/GameBoard";
import { requireUser } from "@/lib/auth";
import { getPublicGame } from "@/lib/server/plays";
import { uuidSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Play", robots: { index: false } };

export default async function PlayPage({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params;
  if (!uuidSchema.safeParse(gameId).success) notFound();

  const user = await requireUser(`/play/${gameId}`);
  const game = await getPublicGame(gameId);
  if (!game) notFound();

  if (game.ownerId === user.id) {
    return (
      <main className="page max-w-xl py-20 text-center">
        <div className="card space-y-4 p-10">
          <h1 className="font-display text-3xl">This is your game</h1>
          <p className="text-cream/60">
            You already know what&apos;s inside, so you can&apos;t play it. Send the link to your partner and watch
            the results come in.
          </p>
          <Link href={`/games/${game.id}/edit`} className="btn-primary">Back to my game</Link>
        </div>
      </main>
    );
  }

  return (
    <GameBoard
      game={{
        id: game.id,
        title: game.title,
        message: game.message,
        chooseSeconds: game.chooseSeconds,
        swapSeconds: game.swapSeconds,
        hostName: game.hostName,
      }}
    />
  );
}
