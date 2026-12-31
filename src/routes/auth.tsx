import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

// The old sign-in address. Kept so bookmarks and sign-in errors still arrive.
export const Route = createFileRoute("/auth")({
  validateSearch: z.object({
    error: z.string().optional(),
    error_description: z.string().optional(),
  }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/admin/login", search });
  },
});
