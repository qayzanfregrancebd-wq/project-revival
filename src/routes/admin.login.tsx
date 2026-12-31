import { SignInButton, SignOutButton } from "@lovable.dev/lovable-auth-js";
import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { z } from "zod";
import { PageHeader } from "@/components/site/PageHeader";
import { isAdmin } from "@/lib/admin.functions";
import { lovable } from "@/integrations/lovable-client";

export const Route = createFileRoute("/admin/login")({
  validateSearch: z.object({
    error: z.string().optional(),
    error_description: z.string().optional(),
  }),
  beforeLoad: async ({ context }) => {
    if (context.session && (await isAdmin())) throw redirect({ to: "/admin" });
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
  const { session } = Route.useRouteContext();
  const { error, error_description: description } = Route.useSearch();
  const refresh = () => {
    void router.invalidate();
  };

  return (
    <>
      <PageHeader eyebrow="Store management" title="Sign in" />
      <section className="wrap py-[clamp(2rem,4vw,4rem)]">
        <div className="mx-auto grid max-w-md gap-5 border border-border bg-card p-6">
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error === "access_denied"
                ? "This account is not allowed to sign in."
                : "Sign-in did not complete. Please try again."}
              {description ? ` ${description}` : ""}
            </p>
          ) : null}
          {session ? (
            <>
              <p role="alert" className="text-sm text-muted-foreground">
                This account cannot manage the store. Sign out, then sign in with the admin account.
              </p>
              <SignOutButton client={lovable.auth} callbackURL="/admin/login" onSignedOut={refresh}>
                <button type="button" className="btn w-full">
                  Sign out
                </button>
              </SignOutButton>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Sign in with the store admin account to manage perfumes, offers, orders and delivery
                charges.
              </p>
              <SignInButton
                client={lovable.auth}
                callbackURL="/admin"
                errorCallbackURL="/admin/login"
                locale="en"
                onSignedIn={refresh}
                render={(props, { pending, error: failed }) => (
                  <>
                    <button type="button" className="btn w-full" {...props}>
                      {pending ? "Please wait…" : "Sign in"}
                    </button>
                    {failed ? (
                      <p role="alert" className="text-sm text-destructive">
                        {failed.message}
                      </p>
                    ) : null}
                  </>
                )}
              />
            </>
          )}
          <p className="text-center text-xs text-muted-foreground">
            Only the store admin can manage the store. Other accounts have no admin access.
          </p>
        </div>
      </section>
    </>
  );
}
