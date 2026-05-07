import { describe, it, expect } from "vitest";
import { extractRelevant } from "@/lib/scraper/extract";

describe("extractRelevant", () => {
  it("strips nav/footer/aside/script", () => {
    const html = `
      <html><body>
        <nav>NAV CONTENT</nav>
        <header>HEAD</header>
        <main><h1>Pricing</h1><table><tr><td>$25</td></tr></table></main>
        <aside>SIDEBAR</aside>
        <footer>FOOTER</footer>
        <script>alert(1)</script>
      </body></html>
    `;
    const out = extractRelevant(html);
    expect(out).toContain("Pricing");
    expect(out).toContain("$25");
    expect(out).not.toContain("NAV CONTENT");
    expect(out).not.toContain("FOOTER");
    expect(out).not.toContain("alert");
  });

  it("returns body when no main tag", () => {
    const html = `<html><body><div>price $99</div></body></html>`;
    expect(extractRelevant(html)).toContain("$99");
  });

  it("trims whitespace", () => {
    const out = extractRelevant("<main>   x   </main>");
    expect(out.length).toBeLessThan(20);
  });
});
