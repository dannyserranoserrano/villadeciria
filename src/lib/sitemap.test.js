import { describe, it, expect } from "vitest";
import { buildSitemapXml, BASE_URLS } from "./sitemap";

describe("buildSitemapXml", () => {
  it("incluye las URLs base", () => {
    const xml = buildSitemapXml();
    expect(xml).toContain("<urlset");
    expect(xml.trim().endsWith("</urlset>")).toBe(true);
    expect(xml).toContain("<loc>https://www.villadeciria.com/</loc>");
    expect(xml).toContain("https://www.villadeciria.com/calendario");
    expect(xml).not.toContain("/encuestas");
  });

  it("añade las páginas de evento", () => {
    const xml = buildSitemapXml(BASE_URLS, [{ id: 26 }, { id: 25 }]);
    expect(xml).toContain("https://www.villadeciria.com/eventos/26");
    expect(xml).toContain("https://www.villadeciria.com/eventos/25");
  });
});
