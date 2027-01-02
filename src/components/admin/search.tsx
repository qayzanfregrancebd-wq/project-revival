import { Search, X } from "lucide-react";
import { useDeferredValue, useState } from "react";

/** Every typed word must appear somewhere, ignoring case and order. */
export function matches(query: string, ...fields: (string | null | undefined)[]): boolean {
  const text = fields.filter(Boolean).join(" ").toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}

/** term follows the keyboard; query lags a little on slow devices so typing never stutters. */
export function useSearch() {
  const [term, setTerm] = useState("");
  const query = useDeferredValue(term).trim();
  return { term, setTerm, query };
}

export function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div role="search" className="relative w-full max-w-md">
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-copper" />
      <input
        type="text"
        enterKeyHint="search"
        aria-label={placeholder.replace(/\.+$|…$/g, "")}
        placeholder={placeholder}
        className="field w-full"
        style={{ paddingLeft: "2.5rem", paddingRight: "2.75rem" }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => (e.key === "Escape" ? onChange("") : undefined)}
      />
      {value ? (
        <button type="button" aria-label="Clear search" className="absolute right-0 top-1/2 grid size-11 -translate-y-1/2 place-items-center text-muted-foreground hover:text-copper" onClick={() => onChange("")}>
          <X className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

export function NoResults({ query }: { query: string }) {
  return (
    <p role="status" className="mt-4 break-words border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
      No results found for “{query}”.
    </p>
  );
}
