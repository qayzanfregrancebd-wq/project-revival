import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Asked on the server: is the signed-in account the store admin? Signed-out callers are rejected. */
export const checkAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (error) throw new Error("Could not check access");
    return data === true;
  });

/** For page guards: any failure counts as "not admin". */
export async function isAdmin(): Promise<boolean> {
  try {
    return await checkAdmin();
  } catch {
    return false;
  }
}
