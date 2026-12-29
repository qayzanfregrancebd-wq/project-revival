// Images by name. Names starting with photo- are the owner's bottle photos; the rest are stand-ins to replace.
import s0 from "@/assets/placeholders/bottle-bois-rouge-sm.webp.asset.json";
import l0 from "@/assets/placeholders/bottle-bois-rouge-lg.webp.asset.json";
import s1 from "@/assets/placeholders/bottle-signature-sm.webp.asset.json";
import l1 from "@/assets/placeholders/bottle-signature-lg.webp.asset.json";
import s2 from "@/assets/placeholders/collection-decants-sm.webp.asset.json";
import l2 from "@/assets/placeholders/collection-decants-lg.webp.asset.json";
import s3 from "@/assets/placeholders/collection-middle-eastern-sm.webp.asset.json";
import l3 from "@/assets/placeholders/collection-middle-eastern-lg.webp.asset.json";
import s4 from "@/assets/placeholders/note-amber-sm.webp.asset.json";
import l4 from "@/assets/placeholders/note-amber-lg.webp.asset.json";
import s5 from "@/assets/placeholders/note-cinnamon-sm.webp.asset.json";
import l5 from "@/assets/placeholders/note-cinnamon-lg.webp.asset.json";
import s6 from "@/assets/placeholders/note-lavender-sm.webp.asset.json";
import l6 from "@/assets/placeholders/note-lavender-lg.webp.asset.json";
import s7 from "@/assets/placeholders/photo-afnan-supremacy-sm.webp.asset.json";
import l7 from "@/assets/placeholders/photo-afnan-supremacy-lg.webp.asset.json";
import s8 from "@/assets/placeholders/photo-asad-bourbon-sm.webp.asset.json";
import l8 from "@/assets/placeholders/photo-asad-bourbon-lg.webp.asset.json";
import s9 from "@/assets/placeholders/photo-hawas-ice-sm.webp.asset.json";
import l9 from "@/assets/placeholders/photo-hawas-ice-lg.webp.asset.json";
import s10 from "@/assets/placeholders/photo-kenzo-homme-sm.webp.asset.json";
import l10 from "@/assets/placeholders/photo-kenzo-homme-lg.webp.asset.json";
import s11 from "@/assets/placeholders/photo-khamrah-qahwa-sm.webp.asset.json";
import l11 from "@/assets/placeholders/photo-khamrah-qahwa-lg.webp.asset.json";
import s12 from "@/assets/placeholders/scene-bois-rouge-sm.webp.asset.json";
import l12 from "@/assets/placeholders/scene-bois-rouge-lg.webp.asset.json";
import s13 from "@/assets/placeholders/scene-hero-sm.webp.asset.json";
import l13 from "@/assets/placeholders/scene-hero-lg.webp.asset.json";
import s14 from "@/assets/placeholders/scene-wood-smoke-sm.webp.asset.json";
import l14 from "@/assets/placeholders/scene-wood-smoke-lg.webp.asset.json";

export interface Img {
  sm: string;
  lg: string;
  smW: number;
  w: number;
  h: number;
}

export const IMAGES: Record<string, Img> = {
  "bottle-bois-rouge": { sm: s0.url, lg: l0.url, smW: 360, w: 720, h: 980 },
  "bottle-signature": { sm: s1.url, lg: l1.url, smW: 360, w: 720, h: 954 },
  "collection-decants": { sm: s2.url, lg: l2.url, smW: 768, w: 1600, h: 1067 },
  "collection-middle-eastern": { sm: s3.url, lg: l3.url, smW: 768, w: 1600, h: 1067 },
  "note-amber": { sm: s4.url, lg: l4.url, smW: 240, w: 480, h: 480 },
  "note-cinnamon": { sm: s5.url, lg: l5.url, smW: 240, w: 480, h: 480 },
  "note-lavender": { sm: s6.url, lg: l6.url, smW: 240, w: 480, h: 480 },
  "photo-afnan-supremacy": { sm: s7.url, lg: l7.url, smW: 257, w: 257, h: 484 },
  "photo-asad-bourbon": { sm: s8.url, lg: l8.url, smW: 261, w: 261, h: 597 },
  "photo-hawas-ice": { sm: s9.url, lg: l9.url, smW: 360, w: 517, h: 912 },
  "photo-kenzo-homme": { sm: s10.url, lg: l10.url, smW: 143, w: 143, h: 506 },
  "photo-khamrah-qahwa": { sm: s11.url, lg: l11.url, smW: 321, w: 321, h: 427 },
  "scene-bois-rouge": { sm: s12.url, lg: l12.url, smW: 768, w: 1600, h: 900 },
  "scene-hero": { sm: s13.url, lg: l13.url, smW: 768, w: 1600, h: 900 },
  "scene-wood-smoke": { sm: s14.url, lg: l14.url, smW: 768, w: 1600, h: 1200 },
};

export const IMAGE_KEYS = Object.keys(IMAGES);
export const FALLBACK_IMAGE: Img = { sm: s1.url, lg: l1.url, smW: 360, w: 720, h: 954 };
