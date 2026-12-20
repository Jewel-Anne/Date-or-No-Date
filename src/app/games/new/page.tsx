import type { Metadata } from "next";
import { GameEditor } from "@/components/GameEditor";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "New game" };

export default async function NewGamePage() {
  await requireUser("/games/new");
  return (
    <main className="page max-w-4xl space-y-6 py-8">
      <h1 className="font-display text-4xl">Create a game</h1>
      <GameEditor />
    </main>
  );
}
