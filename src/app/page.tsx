import Link from "next/link";
import { Envelope } from "@/components/Envelope";
import { getUser } from "@/lib/auth";

const steps = [
  {
    title: "Fill ten love letters",
    body: "Write a date idea for each envelope. Place them yourself, or shuffle them so even you are surprised.",
  },
  {
    title: "Send the link",
    body: "Save your game and share one link with your partner. Each player gets exactly one try.",
  },
  {
    title: "Keep it or swap it",
    body: "They pick an envelope, open the rest one by one against the clock, then make the final call.",
  },
  {
    title: "Relive the moment",
    body: "Both of you can download the date card and a replay video of the whole game.",
  },
];

export default async function Home() {
  const user = await getUser();

  return (
    <main className="page">
      <section className="grid items-center gap-12 py-12 md:grid-cols-2 md:py-20">
        <div className="space-y-6">
          <p className="font-script text-3xl text-rose">a game of love letters</p>
          <h1 className="font-display text-5xl leading-tight md:text-6xl">
            Ten envelopes.
            <br />
            One <span className="text-scarlet">date</span>.
          </h1>
          <p className="max-w-md text-lg text-cream/70">
            Hide your best date ideas inside ten sealed letters. Your partner picks one, opens the rest, and
            decides at the very end: keep their envelope, or swap it?
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href={user ? "/games/new" : "/signup?next=/games/new"} className="btn-primary">
              Create a game
            </Link>
            {user && (
              <Link href="/dashboard" className="btn-ghost">
                My games
              </Link>
            )}
          </div>
        </div>

        <div className="relative mx-auto grid w-full max-w-md grid-cols-3 gap-4" aria-hidden="true">
          {[3, 7, 1, 10, 5, 8].map((n, i) => (
            <div
              key={n}
              className="animate-float"
              style={{ animationDelay: `${i * 0.4}s`, ["--tilt" as string]: `${(i % 2 ? 1 : -1) * (2 + i)}deg` }}
            >
              <Envelope number={n} state={i === 4 ? "chosen" : "sealed"} />
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-5 pb-16 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, i) => (
          <div key={step.title} className="card p-6">
            <span className="font-display text-3xl text-scarlet">{i + 1}</span>
            <h2 className="mt-2 font-display text-xl">{step.title}</h2>
            <p className="mt-2 text-sm text-cream/60">{step.body}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
