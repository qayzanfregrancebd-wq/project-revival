<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

# Project rules

- Sign-in uses Lovable Auth hosted pages (`lovable.auth`), never `supabase.auth`. Why: Lovable Auth owns identity here; supabase.auth returns no user.
- Admin rights live only in `public.user_roles` (plain user id, no link to `auth.users`) and are checked with `has_role` in row-level rules. Grant a role by migration only; no code path may let a user promote themselves. Why: prevents privilege escalation.
- Prices, offers, delivery and stock are recalculated on the server in `src/lib/storefront.functions.ts` from the database; the browser's totals are never trusted.
- Store images are Lovable asset pointers under `src/assets`, mapped by name in `src/lib/images.ts`.
- Admin-uploaded pictures go to the private `product-images` storage bucket through `uploadImage` in `src/lib/media.ts`, are recorded in `public.media`, and are shown to visitors through `/api/media/<path>` (`src/routes/api/media.$.ts`). Why: public buckets are blocked in this workspace, and one library keeps pictures reusable.
- A perfume's pictures live in `public.product_images` (saved with the `set_product_images` function, first = main); a trigger copies the main one into `products.image_url`, which the storefront reads. Never write `products.image_url` from app code.
- Stock is one millilitre balance per perfume (`perfume_inventory`), changed only by database functions and the order status trigger (deducts on `confirmed`). Never write it, or `product_sizes.stock`, from app code. Why: history stays complete and overselling is impossible.
