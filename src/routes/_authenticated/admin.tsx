import { ManageAccountButton, SignOutButton } from "@lovable.dev/lovable-auth-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { OffersAdmin } from "@/components/admin/OffersAdmin";
import { OrdersAdmin, SettingsAdmin } from "@/components/admin/OrdersAdmin";
import { ProductsAdmin } from "@/components/admin/ProductsAdmin";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { lovable } from "@/integrations/lovable-client";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin | Qayzan Fragrance" }, { name: "description", content: "Manage offers, perfumes, orders and delivery charges." }, { name: "robots", content: "noindex" }] }),
  component: AdminPage,
});

const TABS = [
  { id: "offers", label: "Offers" },
  { id: "products", label: "Perfumes" },
  { id: "orders", label: "Orders" },
  { id: "settings", label: "Delivery" },
];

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
          <h1 className="mt-2 text-[clamp(2.2rem,1.6rem+2.4vw,4rem)] text-copper">Admin</h1>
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
        <Tabs defaultValue="offers" className="mt-6">
          <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b border-border bg-transparent p-0 [scrollbar-width:none]">
            {TABS.map((t) => (
              <TabsTrigger
                key={t.id}
                value={t.id}
                className="min-h-11 shrink-0 rounded-none border-b-2 border-transparent px-4 text-xs uppercase tracking-[0.18em] text-muted-foreground data-[state=active]:border-copper data-[state=active]:bg-transparent data-[state=active]:text-copper data-[state=active]:shadow-none"
              >
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="offers" className="mt-6">
            <OffersAdmin />
          </TabsContent>
          <TabsContent value="products" className="mt-6">
            <ProductsAdmin />
          </TabsContent>
          <TabsContent value="orders" className="mt-6">
            <OrdersAdmin />
          </TabsContent>
          <TabsContent value="settings" className="mt-6">
            <SettingsAdmin />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
