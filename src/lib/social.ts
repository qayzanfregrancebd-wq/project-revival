// Rules for the store's social page links, shared by Store Settings and the public site.

export type SocialNetwork = "facebook" | "instagram";

export const SOCIAL_URL_MAX = 300;

const NETWORKS = {
  facebook: {
    label: "Facebook",
    host: /^([a-z0-9-]+\.)?(facebook|fb)\.com$/,
    example: "https://www.facebook.com/myfragrancepage",
  },
  instagram: {
    label: "Instagram",
    host: /^([a-z0-9-]+\.)?instagram\.com$/,
    example: "https://www.instagram.com/myfragrancepage/",
  },
} as const;

export type SocialUrlResult = { ok: true; url: string } | { ok: false; error: string };

/** Turns what the admin typed into a safe https link. Empty input is valid and means "no link". */
export function parseSocialUrl(network: SocialNetwork, input: string): SocialUrlResult {
  const { label, host, example } = NETWORKS[network];
  const value = input.trim();
  if (!value) return { ok: true, url: "" };
  const error = `Enter your ${label} page link, for example ${example}`;
  if (/\s/.test(value)) return { ok: false, error };

  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`);
  } catch {
    return { ok: false, error };
  }
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.port)
    return { ok: false, error };
  if (!host.test(url.hostname) || url.pathname === "/") return { ok: false, error };
  url.protocol = "https:";
  if (url.href.length > SOCIAL_URL_MAX)
    return { ok: false, error: `The ${label} link is too long.` };
  return { ok: true, url: url.href };
}

/** A stored value as it may be shown to visitors: a valid link, or "" so the icon stays hidden. */
export function safeSocialUrl(network: SocialNetwork, stored: string | null | undefined): string {
  const result = parseSocialUrl(network, stored ?? "");
  return result.ok ? result.url : "";
}
