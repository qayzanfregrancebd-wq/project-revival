import { ManageAccountButton, SignOutButton } from "@lovable.dev/lovable-auth-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, redirect, useRouter } from "@tanstack/react-router";
import { SECTIONS } from "@/components/admin/sections";
import { isAdmin } from "@/lib/admin.functions";
import { lovable } from "@/integrations/lovable-client";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin")({
  // Checked on the server before any admin page is shown.
  beforeLoad: async () => {
    if (!(await isAdmin())) throw redirect({ to: "/admin/login" });
  },
  head: () => ({ meta: [{ title: "Admin | Qayzan Fragrance" }, { name: "description", content: "Manage offers, perfumes, orders and delivery charges." }, { name: "robots", content: "noindex" }] }),
  component: AdminPage,
});

const navCls =
  "flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-4 text-xs uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-copper data-[status=active]:border-copper data-[status=active]:text-copper lg:border-b-0 lg:border-l-2 lg:px-4";

function AdminPage() {
  const { user } = Route.useRouteContext();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = lovable.auth.useSession();
  // The role is checked by the database; every admin action is also enforced there.
  const role = useQuery({
    queryKey: ["admin", "role", user.id],
    enabled: !!session,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="wrap pb-[clamp(3rem,6vw,6rem)] pt-[clamp(5.5rem,8vw,8rem)]">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 border-b border-border pb-5">
        <div className="min-w-0">
          <p className="eyebrow">Store management</p>
          <h1 className="mt-2 text-[clamp(2.2rem,1.6rem+2.4vw,4rem)] text-copper">Dashboard</h1>
          <p className="mt-1 truncate text-xs text-muted-foreground">{user.label}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <ManageAccountButton client={lovable.auth} locale="en">
            <button type="button" className="btn-ghost">
              Manage account
            </button>
          </ManageAccountButton>
          <SignOutButton
            client={lovable.auth}
            callbackURL="/"
            onSignedOut={() => {
              queryClient.clear();
              void router.invalidate();
            }}
          >
            <button type="button" className="btn-ghost">
              Sign out
            </button>
          </SignOutButton>
        </div>
      </div>

      {role.isError ? (
        <p role="alert" className="mt-8 text-sm text-destructive">We could not check your access. Please reload the page.</p>
      ) : role.data === undefined ? (
        <p className="mt-8 text-sm text-muted-foreground">Checking your access…</p>
      ) : role.data !== true ? (
        <div className="mx-auto mt-10 max-w-md border border-dashed border-border p-8 text-center">
          <h2 className="text-3xl text-cream">No admin access</h2>
          <p className="mt-3 text-sm text-muted-foreground">This account cannot manage the store. Sign in with the admin account.</p>
          <Link to="/" className="btn mt-6">
            Back to the shop
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
          <nav aria-label="Dashboard" className="flex gap-1 overflow-x-auto border-b border-border [scrollbar-width:none] lg:sticky lg:top-24 lg:flex-col lg:gap-0 lg:self-start lg:overflow-visible lg:border-b-0 lg:border-l">
            <Link to="/admin" activeOptions={{ exact: true }} className={navCls}>
              Overview
            </Link>
            {SECTIONS.map((s) => (
              <Link key={s.slug} to="/admin/$section" params={{ section: s.slug }} className={navCls}>
                {s.label}
              </Link>
            ))}
          </nav>
          <div className="min-w-0">
            <Outlet />
          </div>
        </div>
      )}
    </div>
  );
}
