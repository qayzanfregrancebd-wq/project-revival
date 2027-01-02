export const GENDERS = ["male", "female", "unisex"] as const;
export type Gender = (typeof GENDERS)[number];
export const GENDER_LABEL: Record<Gender, string> = { male: "Male", female: "Female", unisex: "Unisex" };

/** A saved value, or null for perfumes nobody has classified yet. */
export const genderOf = (value: unknown): Gender | null => GENDERS.find((g) => g === value) ?? null;

/** Male and Female also show Unisex perfumes; Unisex shows only Unisex. No filter shows everything. */
export function matchesGender(gender: Gender | null | undefined, filter: Gender | undefined): boolean {
  if (!filter) return true;
  return gender === filter || (filter !== "unisex" && gender === "unisex");
}
