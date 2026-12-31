import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { PageHeader } from "@/components/site/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { isAdmin } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/login")({
  validateSearch: z.object({
    error: z.string().optional(),
    error_description: z.string().optional(),
  }),
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session && (await isAdmin())) throw redirect({ to: "/admin" });
    return { signedIn: Boolean(data.session) };
  },
  head: () => ({
    meta: [
      { title: "Admin sign in | Qayzan Fragrance" },
      { name: "description", content: "Sign in to manage the Qayzan store." },
      { property: "og:title", content: "Admin sign in | Qayzan Fragrance" },
      { property: "og:description", content: "Sign in to manage the Qayzan store." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const router = useRouter();
  const { signedIn } = Route.useRouteContext();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [failed, setFailed] = useState("");
  const [pending, setPending] = useState(false);
  const field = "min-h-11 w-full border border-border bg-transparent px-3 text-base";

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    setPending(true);
    setFailed("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setPending(false);
    if (error) return setFailed("Sign-in failed. Check your email and password.");
    // Reloads the guard above, which opens the dashboard for the admin.
    await router.invalidate();
  };
  const signOut = async () => {
    await supabase.auth.signOut();
    await router.invalidate();
  };

  return (
    <>
      <PageHeader eyebrow="Store management" title="Sign in" />
      <section className="wrap py-[clamp(2rem,4vw,4rem)]">
        <div className="mx-auto grid max-w-md gap-5 border border-border bg-card p-6">
          {signedIn ? (
            <>
              <p role="alert" className="text-sm text-muted-foreground">
                This account cannot manage the store. Sign out, then sign in with the admin account.
              </p>
              <button type="button" className="btn w-full" onClick={() => void signOut()}>
                Sign out
              </button>
            </>
          ) : (
            <form className="grid gap-4" onSubmit={(e) => void signIn(e)}>
              <label className="grid gap-1.5 text-sm text-muted-foreground">
                Email
                <input
                  type="email"
                  required
                  autoComplete="username"
                  className={field}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label className="grid gap-1.5 text-sm text-muted-foreground">
                Password
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  className={field}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              {failed ? (
                <p role="alert" className="text-sm text-destructive">
                  {failed}
                </p>
              ) : null}
              <button type="submit" className="btn w-full" disabled={pending}>
                {pending ? "Please wait…" : "Sign in"}
              </button>
            </form>
          )}
          <p className="text-center text-xs text-muted-foreground">
            Only the store admin can manage the store. Other accounts have no admin access.
          </p>
        </div>
      </section>
    </>
  );
}
