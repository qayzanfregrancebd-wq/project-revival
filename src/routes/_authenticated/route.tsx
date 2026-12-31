import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

// Signed-in pages. The sign-in lives in the browser, so these render there. The database enforces access.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) throw redirect({ to: "/admin/login" });
    return { user: { id: user.id, label: user.email ?? "Signed in" } };
  },
  component: () => <Outlet />,
});
