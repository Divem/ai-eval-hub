import * as cheerio from "cheerio";

export function extractRelevant(html: string): string {
  const $ = cheerio.load(html);
  $("nav, header, footer, aside, script, style, noscript, iframe").remove();
  const main = $("main").first();
  const target = main.length ? main : $("body");
  return target.text().replace(/\s+/g, " ").trim();
}
