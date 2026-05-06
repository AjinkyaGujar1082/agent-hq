// Drives a headless browser through every main CRM page and saves PNGs.
// Assumes the server is already running (seed-demo.mjs starts it).

import { chromium } from "playwright";

// Use pre-installed chromium when Playwright's downloader isn't available.
const CHROME_PATH =
  process.env.CHROME_PATH ||
  "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = "http://localhost:4000";

const SHOTS = [
  { file: "01-login.png", path: "/login", before: null },
  { file: "02-dashboard.png", path: "/", before: null },
  { file: "03-leads.png", path: "/leads", before: null },
  { file: "04-customers.png", path: "/customers", before: null },
  { file: "05-customer-detail.png", path: "/customers/1", before: null },
  { file: "06-site-detail.png", path: "/sites/1", before: null },
  { file: "07-inventory.png", path: "/inventory", before: null },
  { file: "08-installations.png", path: "/installations", before: null },
  { file: "09-installation-detail.png", path: "/installations/1", before: null },
  {
    file: "10-new-installation.png",
    path: "/installations/new",
    before: async (page) => {
      // Pick the first customer + site and add a couple of items so the form is populated.
      await page.locator("select").first().selectOption({ index: 1 });
      await sleep(400);
      await page.locator("select").nth(1).selectOption({ index: 1 });
      await sleep(200);
      await page.locator("input[type='date']").first().fill(new Date().toISOString().slice(0, 10));
      await page.locator('input[placeholder="Name of installer"]').fill("Vikram");
      await page.locator("text=+ Add line").click();
      const productSelects = page.locator("table select");
      await productSelects.nth(0).selectOption({ label: /2MP Dome Camera/ });
      await productSelects.nth(1).selectOption({ label: /4-Channel DVR/ });
      // Set quantities
      const qtyInputs = page.locator("table tbody input[type='number']").nth(0);
      await qtyInputs.fill("4");
    },
  },
  { file: "11-amc.png", path: "/amc", before: null },
  { file: "12-tickets.png", path: "/tickets", before: null },
];

async function login(page) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.locator('input[type="email"]').fill("owner@securecrm.local");
  await page.locator('input[type="password"]').fill("owner123");
  await page.locator('button:has-text("Sign in")').click();
  await page.waitForURL(`${BASE}/`, { timeout: 5000 });
  // Wait for dashboard data to load
  await page.waitForLoadState("networkidle");
  await sleep(500);
}

async function main() {
  const outDir = path.join(__dirname);
  const fs2 = await import("node:fs");
  const launchOpts = { headless: true, args: ["--no-sandbox"] };
  if (fs2.existsSync(CHROME_PATH)) launchOpts.executablePath = CHROME_PATH;
  const browser = await chromium.launch(launchOpts);
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1.5,
  });
  const page = await context.newPage();

  console.log("→ login screenshot (logged out)");
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await sleep(300);
  await page.screenshot({ path: path.join(outDir, "01-login.png"), fullPage: true });

  console.log("→ logging in");
  await login(page);

  for (const s of SHOTS.slice(1)) {
    console.log(`→ ${s.file}  (${s.path})`);
    await page.goto(`${BASE}${s.path}`, { waitUntil: "networkidle" });
    await sleep(700);
    if (s.before) {
      try {
        await s.before(page);
        await sleep(400);
      } catch (e) {
        console.warn(`  before-hook for ${s.file} failed:`, e.message);
      }
    }
    await page.screenshot({ path: path.join(outDir, s.file), fullPage: true });
  }

  await browser.close();
  console.log("Done. Screenshots in", outDir);
  // List sizes for sanity check
  for (const s of SHOTS) {
    const p = path.join(outDir, s.file);
    if (fs.existsSync(p)) {
      const kb = (fs.statSync(p).size / 1024).toFixed(0);
      console.log(`  ${s.file}: ${kb}KB`);
    } else {
      console.log(`  ${s.file}: MISSING`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
