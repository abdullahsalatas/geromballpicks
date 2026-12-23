// Live screenshots of a running GEROMBALL Picks server via headless Chrome (CDP).
// usage: BASE=http://localhost:3107 ADMIN_TOKEN=... node scripts/capture-live.mjs [outDir]
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE ?? "http://localhost:3107";
const OUT = process.argv[2] ?? "paper-exports/live-v1";
const TOKEN = process.env.ADMIN_TOKEN;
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

// 1. Desktop product drawer (fresh load, before any full-page viewport resize)
await viewport(1440, 900, false);
await open(`${BASE}/`);
await evaluate("window.scrollTo(0, (document.querySelector('li[data-category]')?.getBoundingClientRect().top ?? 1200) + window.scrollY - 300)");
await sleep(400);
await evaluate("document.querySelector('li[data-category] h3 a')?.click()");
await sleep(900);
const drawerOpen = await evaluate("!!document.querySelector('dialog[open]')");
console.log("drawer open:", drawerOpen);
await shot("desktop-product-drawer.png");

// 2. Desktop home (1440) — full page
await viewport(1440, 900, false);
await open(`${BASE}/`);
await shot("desktop-home.png", true);

// 3. Mobile home (390) — full page
await viewport(390, 844, true);
await open(`${BASE}/`);
await shot("mobile-home.png", true);

// 4. Desktop admin queue — sign in through the real session endpoint
await viewport(1440, 900, false);
if (TOKEN) {
  const res = await fetch(`${BASE}/api/admin/session`, { method: "POST", headers: { "content-type": "application/json", origin: BASE }, body: JSON.stringify({ token: TOKEN }) });
  const cookie = res.headers.get("set-cookie")?.split(";")[0];
  console.log("admin session:", res.status, cookie ? "cookie issued" : "no cookie");
  if (cookie) {
    const [name, value] = cookie.split("=");
    await send("Network.setCookie", { name, value, url: BASE, httpOnly: true, sameSite: "Strict" });
  }
}
await open(`${BASE}/admin/queue`);
await shot("desktop-admin-queue.png", true);

ws.close();
chrome.kill();
process.exit(0);
