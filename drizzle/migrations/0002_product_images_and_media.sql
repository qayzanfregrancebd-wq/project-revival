CREATE TABLE public.media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket text NOT NULL DEFAULT 'product-images',
  path text NOT NULL,
  url text NOT NULL,
  name text NOT NULL,
  folder text NOT NULL DEFAULT 'Perfumes',
  content_type text NOT NULL DEFAULT '',
  size_bytes integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (bucket, path)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media TO authenticated;
GRANT ALL ON public.media TO service_role;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read media" ON public.media FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins insert media" ON public.media FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update media" ON public.media FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete media" ON public.media FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  media_id uuid REFERENCES public.media(id) ON DELETE SET NULL,
  url text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_images_product_idx ON public.product_images (product_id, position);
CREATE INDEX product_images_media_idx ON public.product_images (media_id);
CREATE UNIQUE INDEX product_images_one_primary ON public.product_images (product_id) WHERE is_primary;
GRANT SELECT ON public.product_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_images TO authenticated;
GRANT ALL ON public.product_images TO service_role;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads product images" ON public.product_images FOR SELECT TO anon USING (true);
CREATE POLICY "Signed-in reads product images" ON public.product_images FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins insert product images" ON public.product_images FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update product images" ON public.product_images FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete product images" ON public.product_images FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

-- Keep each perfume's existing picture field equal to its main uploaded picture.
CREATE FUNCTION public.sync_product_image() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE pid uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN pid := OLD.product_id; ELSE pid := NEW.product_id; END IF;
  UPDATE public.products p
     SET image_url = (SELECT i.url FROM public.product_images i WHERE i.product_id = pid ORDER BY i.is_primary DESC, i.position, i.created_at LIMIT 1)
   WHERE p.id = pid;
  RETURN NULL;
END $$;
CREATE TRIGGER product_images_sync AFTER INSERT OR UPDATE OR DELETE ON public.product_images
  FOR EACH ROW EXECUTE FUNCTION public.sync_product_image();

-- Replacing a library picture updates every perfume that uses it.
CREATE FUNCTION public.sync_media_url() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.url IS DISTINCT FROM OLD.url THEN
    UPDATE public.product_images SET url = NEW.url WHERE media_id = NEW.id;
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER media_url_sync AFTER UPDATE ON public.media
  FOR EACH ROW EXECUTE FUNCTION public.sync_media_url();

-- Replace a perfume's picture list in one step; the first picture is the main one.
CREATE FUNCTION public.set_product_images(_product_id uuid, _images jsonb) RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  DELETE FROM public.product_images WHERE product_id = _product_id;
  INSERT INTO public.product_images (product_id, media_id, url, position, is_primary)
  SELECT _product_id, nullif(x->>'media_id', '')::uuid, x->>'url', (ord - 1)::int, ord = 1
    FROM jsonb_array_elements(_images) WITH ORDINALITY AS t(x, ord);
END $$;
REVOKE EXECUTE ON FUNCTION public.set_product_images(uuid, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_product_images(uuid, jsonb) TO authenticated, service_role;

CREATE POLICY "Admins list store images" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins upload store images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins replace store images" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin'))) WITH CHECK (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete store images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin')));