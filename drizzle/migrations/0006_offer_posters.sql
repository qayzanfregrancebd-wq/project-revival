CREATE TABLE public.offer_posters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT 'Offer poster' CHECK (char_length(title) BETWEEN 1 AND 120),
  image_url text NOT NULL CHECK (image_url ~ '^(https://|/api/media/)'),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.offer_posters TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.offer_posters TO authenticated;
GRANT ALL ON public.offer_posters TO service_role;
ALTER TABLE public.offer_posters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads enabled posters" ON public.offer_posters FOR SELECT TO anon USING (is_active);
CREATE POLICY "Admins manage posters" ON public.offer_posters FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Signed-in reads enabled posters" ON public.offer_posters FOR SELECT TO authenticated USING (is_active);

-- A library picture used by a poster cannot be deleted, and replacing it updates the poster.
CREATE FUNCTION public.block_poster_media_delete() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.offer_posters p WHERE p.image_url = OLD.url) THEN
    RAISE EXCEPTION 'media_in_use' USING ERRCODE = 'P0001';
  END IF;
  RETURN OLD;
END $$;
CREATE TRIGGER media_block_poster_delete BEFORE DELETE ON public.media FOR EACH ROW EXECUTE FUNCTION public.block_poster_media_delete();
CREATE FUNCTION public.sync_poster_media() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  UPDATE public.offer_posters SET image_url = NEW.url WHERE image_url = OLD.url;
  RETURN NEW;
END $$;
CREATE TRIGGER media_sync_posters AFTER UPDATE OF url ON public.media FOR EACH ROW EXECUTE FUNCTION public.sync_poster_media();
