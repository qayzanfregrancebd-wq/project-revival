/** The dashboard's sections, in menu order. Overview lives at /admin itself. */
export const SECTIONS = [
  { slug: "perfumes", label: "Perfumes" },
  { slug: "inventory", label: "Inventory" },
  { slug: "orders", label: "Orders" },
  { slug: "offers", label: "Offers" },
  { slug: "perfume-section", label: "Perfume Section" },
  { slug: "discounts", label: "Product Discount Management" },
  { slug: "popup", label: "Promotional Popup Manager" },
  { slug: "content", label: "Website Content" },
  { slug: "images", label: "Image Library" },
  { slug: "customers", label: "Customers" },
  { slug: "settings", label: "Store Settings" },
] as const;

export type SectionSlug = (typeof SECTIONS)[number]["slug"];
export const sectionOf = (slug: string) => SECTIONS.find((s) => s.slug === slug);
