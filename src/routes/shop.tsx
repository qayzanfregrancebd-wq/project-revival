import { createFileRoute, Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { EmptyState, meta, PageHeader, ProductGrid } from "@/components/site/PageHeader";
import { ProductCard } from "@/components/site/ProductCard";
import { useStore } from "@/hooks/use-store";
import { brandsOf, hasBrand } from "@/lib/brands";
import { GENDER_LABEL, GENDERS, genderOf, matchesGender, type Gender } from "@/lib/gender";

const CATEGORIES = [
  { id: "designer", label: "Designer & Niche" },
  { id: "middle_eastern", label: "Middle Eastern" },
];
const SCENTS = ["Woody", "Oriental", "Fresh", "Gourmand", "Floral"];

interface ShopSearch {
  category?: string;
  scent?: string;
  q?: string;
  brand?: string;
  gender?: Gender;
}

export const Route = createFileRoute("/shop")({
  validateSearch: (s: Record<string, unknown>): ShopSearch => {
    const out: ShopSearch = {};
    const category = s["category"];
    const scent = s["scent"];
    const q = s["q"];
    if (typeof category === "string" && category) out.category = category.slice(0, 40);
    if (typeof scent === "string" && scent) out.scent = scent.slice(0, 40);
    if (typeof q === "string" && q) out.q = q.slice(0, 60);
    const brand = s["brand"];
    if (typeof brand === "string" && brand) out.brand = brand.slice(0, 80);
    const gender = genderOf(s["gender"]);
    if (gender) out.gender = gender;
    return out;
  },
  head: () => ({ meta: meta("Shop Perfumes | Qayzan Fragrance", "Browse designer, niche and Middle Eastern perfumes at Qayzan Fragrance. Cash on Delivery across Bangladesh.") }),
  component: ShopPage,
});

const chip = (on: boolean) =>
  `inline-flex min-h-11 shrink-0 items-center border px-4 text-xs uppercase tracking-[0.16em] transition-colors ${
    on ? "border-copper bg-copper text-background" : "border-border text-cream hover:border-copper hover:text-copper"
  }`;

function ShopPage() {
  const { products } = useStore();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const q = (search.q ?? "").toLowerCase();
  const list = products.filter(
    (p) =>
      (!search.brand || hasBrand(p, search.brand)) &&
      matchesGender(p.gender, search.gender) &&
      (!search.category || p.category === search.category) &&
      (!search.scent || p.scentFamily.toLowerCase() === search.scent.toLowerCase()) &&
      (!q || `${p.name} ${brandsOf(p).join(" ")} ${p.notes}`.toLowerCase().includes(q)),
  );
  const without = (key: keyof ShopSearch): ShopSearch => {
    const next = { ...search };
    delete next[key];
    return next;
  };

  return (
    <>
      <PageHeader eyebrow="The Collection" title="Shop">
        <p>Every perfume we carry, poured as decants. Pick a perfume, then choose your size.</p>
      </PageHeader>
      <section className="wrap py-[clamp(2rem,4vw,4rem)]">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-center">
          <div className="grid min-w-0 gap-2">
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Collection">
              <Link to="/shop" search={without("category")} className={chip(!search.category)}>
                All
              </Link>
              {CATEGORIES.map((c) => (
                <Link key={c.id} to="/shop" search={{ ...search, category: c.id }} className={chip(search.category === c.id)}>
                  {c.label}
                </Link>
              ))}
            </div>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Scent family">
              <Link to="/shop" search={without("scent")} className={chip(!search.scent)}>
                Any scent
              </Link>
              {SCENTS.map((s) => (
                <Link key={s} to="/shop" search={{ ...search, scent: s }} className={chip(search.scent?.toLowerCase() === s.toLowerCase())}>
                  {s}
                </Link>
              ))}
            </div>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Gender">
              <Link to="/shop" search={without("gender")} className={chip(!search.gender)}>
                Any gender
              </Link>
              {GENDERS.map((g) => (
                <Link key={g} to="/shop" search={{ ...search, gender: g }} className={chip(search.gender === g)}>
                  {GENDER_LABEL[g]}
                </Link>
              ))}
            </div>
          </div>
          <label className="relative block">
            <span className="sr-only">Search perfumes</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              maxLength={60}
              defaultValue={search.q ?? ""}
              onChange={(e) => {
                const value = e.target.value.trim();
                void navigate({ to: ".", search: value ? { ...search, q: value } : without("q"), replace: true });
              }}
              placeholder="Search perfumes"
              className="field pl-9"
            />
          </label>
        </div>

        {search.brand ? (
          <Link to="/shop" search={without("brand")} aria-label={`Remove brand filter ${search.brand}`} className={`${chip(true)} mt-4 gap-2`}>
            {search.brand} <span aria-hidden>×</span>
          </Link>
        ) : null}

        <p className="mt-6 text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {list.length} {list.length === 1 ? "perfume" : "perfumes"}
        </p>
        <div className="mt-4">
          {list.length > 0 ? (
            <ProductGrid>
              {list.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </ProductGrid>
          ) : (
            <EmptyState title="Nothing here yet">
              <p>No perfume matches these filters.</p>
              <Link to="/shop" className="btn mt-6">
                Clear filters
              </Link>
            </EmptyState>
          )}
        </div>
      </section>
    </>
  );
}
