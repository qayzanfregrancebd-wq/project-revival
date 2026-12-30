import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SocialLinks } from "@/components/site/SocialLinks";
import { parseSocialUrl, safeSocialUrl } from "@/lib/social";

describe("social links", () => {
  it("accepts page links and stores them as https", () => {
    expect(parseSocialUrl("facebook", " facebook.com/myfragrancepage ")).toEqual({
      ok: true,
      url: "https://facebook.com/myfragrancepage",
    });
    expect(parseSocialUrl("facebook", "https://www.facebook.com/profile.php?id=123")).toEqual({
      ok: true,
      url: "https://www.facebook.com/profile.php?id=123",
    });
    expect(parseSocialUrl("instagram", "http://www.instagram.com/myfragrancepage/")).toEqual({
      ok: true,
      url: "https://www.instagram.com/myfragrancepage/",
    });
    expect(parseSocialUrl("instagram", "  ")).toEqual({ ok: true, url: "" });
  });

  it.each([
    "javascript:alert(1)",
    "https://evil.com/facebook.com/page",
    "https://facebook.com.evil.com/page",
    "https://notfacebook.com/page",
    "https://user@facebook.com/page",
    "https://www.facebook.com/",
    "https://www.instagram.com/page",
    "my page",
  ])("rejects %s as a Facebook link", (value) => {
    expect(parseSocialUrl("facebook", value).ok).toBe(false);
    expect(safeSocialUrl("facebook", value)).toBe("");
  });

  it("shows only the saved links, opening safely in a new tab", () => {
    render(<SocialLinks facebookUrl="https://www.facebook.com/q" instagramUrl="" />);
    const link = screen.getByRole("link", { name: /facebook/i });
    expect(link).toHaveAttribute("href", "https://www.facebook.com/q");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.queryByRole("link", { name: /instagram/i })).not.toBeInTheDocument();
  });

  it("renders nothing when both are empty", () => {
    const { container } = render(<SocialLinks facebookUrl="" instagramUrl="" />);
    expect(container).toBeEmptyDOMElement();
  });
});
