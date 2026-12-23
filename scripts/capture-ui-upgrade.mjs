// Live screenshots for the mega-menu nav + floating testimony card upgrade (headless Chrome, CDP).
// usage: BASE=http://localhost:3107 node scripts/capture-ui-upgrade.mjs [outDir]
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE ?? "http://localhost:3107";
const OUT = process.argv[2] ?? "paper-exports/live-v1";
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn("google-chrome", ["--headless=new", "--no-sandbox", "--hide-scrollbars", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/chrome-live-${port}`, "about:blank"], { stdio: "ignore" });

let targets;
for (let i = 0; i < 60 && !targets; i++) {
  try {
    targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  } catch {
    await sleep(200);
  }
}
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;

await send("Page.enable");
await send("Network.enable");
await send("Network.setExtraHTTPHeaders", { headers: { "Accept-Language": "id-ID,id;q=0.9" } });

async function viewport(width, height, mobile) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
  await send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
}
async function open(url) {
  await send("Page.navigate", { url });
  for (let i = 0; i < 60; i++) {
    if ((await evaluate("document.readyState")) === "complete") break;
    await sleep(150);
  }
  await evaluate("document.fonts.ready.then(() => true)");
  await sleep(1800);
}
async function shot(file, full = false) {
  if (full) {
    // Trigger lazy images / impressions below the fold, then return to top.
    await evaluate(`(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += innerHeight * 0.7) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } scrollTo(0, 0); await Promise.race([Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.addEventListener('load', r); i.addEventListener('error', r); }))), new Promise(r => setTimeout(r, 5000))]); return true; })()`);
    await sleep(600);
  }
  // Grow the emulated viewport to the document height (more reliable than
  // captureBeyondViewport under mobile emulation), then restore it.
  const vp = JSON.parse(await evaluate("JSON.stringify({ w: innerWidth, h: innerHeight, mobile: matchMedia('(pointer: coarse)').matches })"));
  if (full) {
    const h = await evaluate("document.documentElement.scrollHeight");
    // Chrome's GPU texture limit is 8192 device px; beyond it the compositor
    // fills with recycled tiles. Cap DPR so tall pages stay under it.
    const dpr = Math.min(vp.mobile ? 2 : 1, 8000 / h);
    await send("Emulation.setDeviceMetricsOverride", { width: vp.w, height: h, deviceScaleFactor: dpr, mobile: false });
    // Force a fresh paint so the compositor doesn't reuse stale tiles.
    await evaluate("new Promise(r => { scrollTo(0, 0); requestAnimationFrame(() => requestAnimationFrame(() => r(true))); })");
    await sleep(1500);
  }
  // clip is document-relative, so only use it for full-page shots (scrolled to top).
  const clip = full ? { x: 0, y: 0, width: vp.w, height: await evaluate("document.documentElement.scrollHeight"), scale: 1 } : undefined;
  const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip } : {}) });
  if (full) {
    await viewport(vp.w, vp.h, vp.mobile);
    await evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))");
    await sleep(1000);
  }
  fs.writeFileSync(path.join(OUT, file), Buffer.from(r.result.data, "base64"));
  console.log("saved", path.join(OUT, file));
}


const mouse = async (type, x, y) => send("Input.dispatchMouseEvent", { type, x, y, button: "none", pointerType: "mouse" });
const center = async (sel) => JSON.parse(await evaluate(`JSON.stringify((() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })())`));

// 1. Desktop home with the Kategori mega-dropdown open (real mouse hover → Radix pointer path)
await viewport(1440, 900, false);
await open(`${BASE}/`);
const trig = await center('nav[aria-label="Navigasi utama"] button');
await mouse("mouseMoved", trig.x - 40, trig.y + 200);
await mouse("mouseMoved", trig.x, trig.y);
await sleep(900);
console.log("kategori open:", await evaluate("!!document.querySelector('.nav-panel[data-state=open]')"));
await shot("desktop-nav-megamenu.png");
await mouse("mouseMoved", 5, 880);

// 2. /p/[slug] with the overlapping floating testimony card
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1120, deviceScaleFactor: 1, mobile: false });
await open(`${BASE}/p/hydro-flask-wide-mouth-32oz`);
await shot("desktop-product-page-testimony.png");

// 3. Desktop product drawer
await viewport(1440, 900, false);
await open(`${BASE}/`);
await evaluate("window.scrollTo(0, (document.querySelector('li[data-category]')?.getBoundingClientRect().top ?? 1200) + window.scrollY - 300)");
await sleep(400);
await evaluate("document.querySelector('li[data-category] h3 a')?.click()");
await sleep(1200);
console.log("drawer open:", await evaluate("!!document.querySelector('dialog[open]')"));
await shot("desktop-product-drawer.png");

// 4. Mobile home (390) — full page, then the mobile menu sheet open
await viewport(390, 844, true);
await open(`${BASE}/`);
await shot("mobile-home.png", true);
await evaluate("document.querySelector('button[aria-label=\"Buka menu\"]').click()");
await sleep(700);
console.log("mobile sheet open:", await evaluate("!!document.querySelector('dialog[open][aria-label=Menu]')"));
await shot("mobile-nav-sheet.png");

ws.close();
chrome.kill();
process.exit(0);
