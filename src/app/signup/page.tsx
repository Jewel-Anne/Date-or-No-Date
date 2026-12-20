import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";
import { safeRedirectPath } from "@/lib/validation";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="page flex items-center justify-center py-16">
      <AuthForm mode="signup" next={safeRedirectPath(next)} />
    </main>
  );
}
