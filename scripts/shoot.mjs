/**
 * Screenshots of the running LOCAL app for a route × width × theme matrix, plus the two
 * defects a picture hides: horizontal overflow and console errors.
 *
 *   node scripts/shoot.mjs <outdir> "/notes,/stats,!/discover" [1440,390] [dark,light]
 *
 * "!" in front of a route opens it signed out. Env: BASE (default http://localhost:4300),
 * VIEW=grid|shelf|list (note list view), MOTION=1 (keep animations; default is reduced
 * motion, so nothing is caught half way), FULL=0 (first screen only).
 * Signs in with the account from scripts/seed-demo.mjs. Needs Playwright: preinstalled in
 * cloud sessions, elsewhere `npx playwright` once.
 */
import fs from "node:fs";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");

const [, , outDir, routeList, widthList = "1440,390", themeList = "dark,light"] = process.argv;
const base = process.env.BASE ?? "http://localhost:4300";
if (!outDir || !routeList) {
  console.error(
    'Kullanım: node scripts/shoot.mjs <klasör> "/notes,/stats" [1440,390] [dark,light]'
  );
  process.exit(1);
}
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname)) {
  console.error("shoot yalnızca yerel uygulamada çalışır: demo hesabıyla giriş yapıyor.");
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });

const proxy = process.env.HTTPS_PROXY
  ? { server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1" }
  : undefined;
const browser = await chromium.launch({ proxy });
const login = await browser.newContext({ ignoreHTTPSErrors: true });
const loginPage = await login.newPage();
await loginPage.goto(`${base}/login`);
await loginPage.fill("input[type=email]", "demo@digynotes.local");
await loginPage.fill("input[type=password]", "demo-parola-123");
await loginPage.click("button[type=submit]");
await loginPage.waitForURL((url) => !url.pathname.includes("login"), { timeout: 20_000 });
const storageState = await login.storageState();

const jobs = [];
for (const width of widthList.split(",").map(Number))
  for (const theme of themeList.split(","))
    for (const route of routeList.split(",")) jobs.push({ width, theme, route });

let problems = 0;
async function shoot({ width, theme, route }) {
  const anonymous = route.startsWith("!");
  const path = anonymous ? route.slice(1) : route;
  const phone = width < 700;
  const context = await browser.newContext({
    viewport: { width, height: phone ? 844 : 900 },
    isMobile: phone,
    hasTouch: phone,
    ignoreHTTPSErrors: true,
    reducedMotion: process.env.MOTION ? "no-preference" : "reduce",
    storageState: anonymous ? undefined : storageState,
  });
  await context.addInitScript(
    ([savedTheme, view]) => {
      localStorage.setItem("dn_theme", savedTheme);
      localStorage.setItem("dn_intro_seen", "1");
      if (view) localStorage.setItem("dn_posts_view_mode", view);
    },
    [theme, process.env.VIEW]
  );
  const page = await context.newPage();
  const errors = new Set();
  // Failed requests are reported with their URL; the analytics script only exists on Vercel.
  page.on("response", (response) => {
    if (response.status() >= 400 && !response.url().includes("/_vercel/"))
      errors.add(`${response.status()} ${response.url().slice(0, 160)}`);
  });
  page.on("console", (message) => {
    if (message.type() === "error" && !/^Failed to load resource|\/_vercel\//.test(message.text()))
      errors.add(message.text().slice(0, 200));
  });
  page.on("pageerror", (error) => errors.add(error.message.slice(0, 200)));

  const name = `${anonymous ? "anon" : ""}${path.replace(/[/?=&]/g, "_")}-${width}-${theme}`;
  try {
    await page.goto(base + path, { waitUntil: "load", timeout: 30_000 });
    await page.waitForTimeout(2500);
    const full = process.env.FULL !== "0";
    if (full) {
      // Walk down once so lazy images load before the full-page shot.
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < Math.min(height, 6000); y += 500) {
        await page.evaluate((top) => scrollTo(0, top), y);
        await page.waitForTimeout(80);
      }
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(1200);
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    await page.screenshot({ path: `${outDir}/${name}.png`, fullPage: full });
    const ok = overflow <= 0 && errors.size === 0;
    if (!ok) problems++;
    console.log(ok ? "✓" : "✗", name, overflow > 0 ? `taşma ${overflow}px` : "", ...errors);
  } catch (error) {
    problems++;
    console.log("✗", name, error.message.slice(0, 200));
  }
  await context.close();
}

await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (jobs.length) await shoot(jobs.shift());
  })
);
await browser.close();
process.exit(problems ? 1 : 0);
