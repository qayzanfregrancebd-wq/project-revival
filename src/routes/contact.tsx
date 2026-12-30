import { createFileRoute } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import type { CSSProperties } from "react";
import { meta, PageHeader } from "@/components/site/PageHeader";
import { whatsappLink } from "@/components/site/whatsapp";
import { useStore } from "@/hooks/use-store";
import { formatTaka } from "@/lib/pricing";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: meta("Contact | Qayzan Fragrance", "Message Qayzan Fragrance on WhatsApp for orders and questions. Delivery charges inside and outside Dhaka, Cash on Delivery.") }),
  component: ContactPage,
});

function ContactPage() {
  const { settings } = useStore();
  const cards = [
    { t: "Inside Dhaka", d: `Delivery ${formatTaka(settings.deliveryInside)}` },
    { t: "Outside Dhaka", d: `Delivery ${formatTaka(settings.deliveryOutside)}` },
    { t: "Payment", d: "Cash on Delivery" },
  ];
  return (
    <>
      <PageHeader eyebrow="We're here to help" title="Contact">
        <p>The fastest way to reach us is WhatsApp. Ask about a scent, a decant size or your order.</p>
      </PageHeader>
      <section className="wrap py-[clamp(3rem,6vw,6rem)] text-center">
        <a href={whatsappLink(settings.whatsappNumber, "Hello Qayzan, I have a question.")} target="_blank" rel="noopener noreferrer" className="btn" data-reveal>
          <MessageCircle className="size-4" /> Message us on WhatsApp
        </a>
        <ul className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-3">
          {cards.map((c, i) => (
            <li key={c.t} className="border border-border bg-card px-5 py-8" data-reveal style={{ "--d": `${i * 0.1}s` } as CSSProperties}>
              <h2 className="text-2xl text-copper">{c.t}</h2>
              <p className="mt-2 text-sm text-cream/85">{c.d}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
