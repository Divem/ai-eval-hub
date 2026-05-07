import { chromium, type Browser, type Page } from "playwright";

const UA_LIST = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121 Safari/537.36",
];

export type FetchOptions = {
  url: string;
  selector?: string;
  waitFor?: "networkidle" | "domcontentloaded" | "load";
  timeoutMs?: number;
};

export async function fetchPage(opts: FetchOptions, retries = 2): Promise<{ html: string; finalUrl: string }> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    let browser: Browser | undefined;
    try {
      browser = await chromium.launch({ headless: true });
      const context = await browser.newContext({
        userAgent: UA_LIST[attempt % UA_LIST.length],
        viewport: { width: 1280, height: 900 },
      });
      const page: Page = await context.newPage();
      await page.goto(opts.url, {
        waitUntil: opts.waitFor ?? "networkidle",
        timeout: opts.timeoutMs ?? 30000,
      });
      const html = opts.selector
        ? (await page.locator(opts.selector).innerHTML().catch(() => page.content()))
        : await page.content();
      const finalUrl = page.url();
      await browser.close();
      return { html, finalUrl };
    } catch (e) {
      lastErr = e;
      if (browser) await browser.close().catch(() => {});
      const backoff = 1000 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, backoff));
    }
  }
  throw lastErr;
}
