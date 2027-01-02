/** All brands of a perfume. Records with only the single old field still work. */
export const brandsOf = (p: { brand: string; brands?: string[] | null | undefined }): string[] =>
  p.brands?.length ? p.brands : [p.brand];

export const sameBrand = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const hasBrand = (p: Parameters<typeof brandsOf>[0], brand: string) => brandsOf(p).some((b) => sameBrand(b, brand));

export const MAX_BRANDS = 10;

/** Adds a name unless it is blank or already there. A brand used elsewhere keeps its spelling. */
export function addBrand(list: string[], typed: string, known: string[] = []): string[] {
  const name = typed.trim().replace(/\s+/g, " ").slice(0, 80);
  if (!name || list.length >= MAX_BRANDS || list.some((b) => sameBrand(b, name))) return list;
  return [...list, known.find((b) => sameBrand(b, name)) ?? name];
}

/** Every brand once, in alphabetical order. */
export function allBrands(products: Parameters<typeof brandsOf>[0][]): string[] {
  const seen = new Map<string, string>();
  for (const name of products.flatMap(brandsOf)) if (!seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name);
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}
