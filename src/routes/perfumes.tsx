import { createFileRoute } from "@tanstack/react-router";
import { EmptyState, meta, PageHeader } from "@/components/site/PageHeader";
import { Poster, usePerfumeSection } from "@/components/site/PerfumeSection";

export const Route = createFileRoute("/perfumes")({
  head: () => ({ meta: meta("Perfumes | Qayzan Fragrance", "Perfume collections at Qayzan Fragrance.") }),
  component: PerfumesPage,
});

function PerfumesPage() {
  const { data, isPending } = usePerfumeSection();
  return (
    <>
      <PageHeader eyebrow={data?.settings.eyebrow || "Qayzan"} title={data?.settings.heading || "Perfumes"} />
      <section className="wrap py-[clamp(2rem,4vw,4rem)]">
        {data && data.posters.length > 0 ? (
          <div className="grid grid-cols-2 items-start gap-3 md:gap-5 lg:grid-cols-3 lg:gap-7">
            {data.posters.map((p) => (
              <Poster key={p.id} poster={p} />
            ))}
          </div>
        ) : isPending ? null : (
          <EmptyState title="Nothing here yet">
            <p>Please check back soon.</p>
          </EmptyState>
        )}
      </section>
    </>
  );
}
