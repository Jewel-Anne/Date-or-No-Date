import Link from "next/link";
import { getUser } from "@/lib/auth";
import { logOut } from "@/app/actions/auth";
import { Logo } from "@/components/Logo";

export async function Header() {
  const user = await getUser();

  return (
    <header className="page flex items-center justify-between py-5">
      <Link href="/" aria-label="Date or No Date home">
        <Logo />
      </Link>
      <nav className="flex items-center gap-3 text-sm">
        {user ? (
          <>
            <Link href="/dashboard" className="btn-ghost">My games</Link>
            <form action={logOut}>
              <button className="text-cream/60 hover:text-rose">Log out</button>
            </form>
          </>
        ) : (
          <>
            <Link href="/login" className="text-cream/80 hover:text-rose">Log in</Link>
            <Link href="/signup" className="btn-primary px-5! py-2!">Sign up</Link>
          </>
        )}
      </nav>
    </header>
  );
}
