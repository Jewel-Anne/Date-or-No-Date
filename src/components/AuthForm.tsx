"use client";

import Link from "next/link";
import { useActionState } from "react";
import { logIn, signUp, type AuthState } from "@/app/actions/auth";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next: string }) {
  const action = mode === "login" ? logIn : signUp;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, {});
  const otherHref = `/${mode === "login" ? "signup" : "login"}?next=${encodeURIComponent(next)}`;

  return (
    <form action={formAction} className="card mx-auto w-full max-w-md space-y-5 p-8">
      <input type="hidden" name="next" value={next} />
      <div className="space-y-1 text-center">
        <h1 className="font-display text-3xl text-cream">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="text-sm text-cream/60">
          {mode === "login" ? "Log in to host or play." : "One account to host games or play them."}
        </p>
      </div>

      {mode === "signup" && (
        <label className="field">
          <span>Your name</span>
          <input name="displayName" required maxLength={60} autoComplete="nickname" />
        </label>
      )}
      <label className="field">
        <span>Email</span>
        <input name="email" type="email" required maxLength={254} autoComplete="email" />
      </label>
      <label className="field">
        <span>Password</span>
        <input
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
      </label>

      {state.error && <p role="alert" className="text-sm text-rose">{state.error}</p>}
      {state.message && <p role="status" className="text-sm text-gold">{state.message}</p>}

      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "One moment…" : mode === "login" ? "Log in" : "Sign up"}
      </button>

      <p className="text-center text-sm text-cream/60">
        {mode === "login" ? "New here? " : "Already have an account? "}
        <Link href={otherHref} className="text-rose underline-offset-4 hover:underline">
          {mode === "login" ? "Sign up" : "Log in"}
        </Link>
      </p>
    </form>
  );
}
