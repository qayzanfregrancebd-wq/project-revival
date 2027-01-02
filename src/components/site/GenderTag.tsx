import { GENDER_LABEL, type Gender } from "@/lib/gender";

/** Small bronze label. Shows nothing until the perfume has a gender. */
export function GenderTag({ gender, className = "" }: { gender: Gender | null | undefined; className?: string }) {
  if (!gender) return null;
  return (
    <span data-testid="gender" className={`inline-block w-fit border border-copper/40 px-2 py-0.5 text-[0.62rem] uppercase tracking-[0.22em] text-copper ${className}`}>
      {GENDER_LABEL[gender]}
    </span>
  );
}
