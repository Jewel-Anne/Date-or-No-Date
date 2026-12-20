import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";
import { safeRedirectPath } from "@/lib/validation";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <main className="page flex flex-col items-center justify-center gap-4 py-16">
      {error === "confirm" && (
        <p role="alert" className="text-sm text-rose">
          That confirmation link is invalid or expired. Try logging in or signing up again.
        </p>
      )}
      <AuthForm mode="login" next={safeRedirectPath(next)} />
    </main>
  );
}
