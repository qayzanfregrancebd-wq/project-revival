import { createFileRoute } from "@tanstack/react-router";
import { OverviewAdmin } from "@/components/admin/OverviewAdmin";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [{ title: "Overview | Qayzan Admin" }, { name: "description", content: "Orders, stock, offers and pictures at a glance." }, { name: "robots", content: "noindex" }] }),
  component: OverviewAdmin,
});
