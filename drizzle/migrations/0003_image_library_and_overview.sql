-- A library picture that a perfume still uses cannot be deleted.
CREATE FUNCTION public.block_used_media_delete() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.product_images i WHERE i.media_id = OLD.id OR i.url = OLD.url) THEN
    RAISE EXCEPTION 'media_in_use' USING ERRCODE = 'P0001', HINT = 'Remove the picture from every perfume that uses it first.';
  END IF;
  RETURN OLD;
END $$;
CREATE TRIGGER media_block_used_delete BEFORE DELETE ON public.media
  FOR EACH ROW EXECUTE FUNCTION public.block_used_media_delete();

CREATE INDEX media_folder_idx ON public.media (folder);
CREATE INDEX media_created_idx ON public.media (created_at DESC, id);

-- Folders of the image library with their picture counts (row-level rules apply: admins only).
CREATE FUNCTION public.media_folders() RETURNS TABLE (folder text, pictures bigint) LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT m.folder, count(*) FROM public.media m GROUP BY m.folder ORDER BY m.folder
$$;
REVOKE EXECUTE ON FUNCTION public.media_folders() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.media_folders() TO authenticated, service_role;

-- Dashboard totals, counted in the database (row-level rules apply: admins only see orders, subscribers and pictures).
CREATE FUNCTION public.admin_overview() RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT jsonb_build_object(
    'perfumes', (SELECT count(*) FROM public.products),
    'hidden_perfumes', (SELECT count(*) FROM public.products WHERE NOT is_active),
    'low_stock', (SELECT count(*) FROM public.product_sizes WHERE stock BETWEEN 1 AND 5),
    'out_of_stock', (SELECT count(*) FROM public.product_sizes WHERE stock <= 0),
    'orders', (SELECT count(*) FROM public.orders),
    'pending_orders', (SELECT count(*) FROM public.orders WHERE status = 'pending'),
    'sales', (SELECT coalesce(sum(total), 0) FROM public.orders WHERE status <> 'cancelled'),
    'live_offers', (SELECT count(*) FROM public.offers WHERE is_active AND starts_at <= now() AND (ends_at IS NULL OR ends_at > now())),
    'subscribers', (SELECT count(*) FROM public.newsletter_subscribers),
    'pictures', (SELECT count(*) FROM public.media)
  )
$$;
REVOKE EXECUTE ON FUNCTION public.admin_overview() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_overview() TO authenticated, service_role;