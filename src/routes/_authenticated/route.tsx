import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

// Signed-in pages. The database still enforces who may read or change store data.
export const Route = createFileRoute("/_authenticated")({
  beforeLoad: ({ context }) => {
    const user = context.session?.user;
    if (!user) throw redirect({ to: "/admin/login" });
    return { user: { id: user.id, label: user.name ?? user.email ?? "Signed in" } };
  },
  component: () => <Outlet />,
});
