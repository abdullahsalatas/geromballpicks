// usage: node capture.mjs <html> <out.png|outdir> <width> <height> <scale> [t | frames fps]
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const [,, html, out, W, H, S, mode, fps] = process.argv;
const port = 9300 + Math.floor(Math.random()*500);
const chrome = spawn("google-chrome", ["--headless=new","--no-sandbox","--disable-gpu","--hide-scrollbars",`--remote-debugging-port=${port}`,`--user-data-dir=/tmp/chrome-cap-${port}`,"about:blank"], {stdio:"ignore"});
const sleep = ms => new Promise(r=>setTimeout(r,ms));
let targets;
for (let i=0;i<50;i++){ try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200);} }
const page = targets.find(t=>t.type==="page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r);
let id=0; const pending=new Map();
ws.onmessage = e => { const m=JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id);} };
const send=(method,params={})=>new Promise(r=>{const i=++id; pending.set(i,r); ws.send(JSON.stringify({id:i,method,params}));});
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride",{width:+W,height:+H,deviceScaleFactor:+S,mobile:false});
await send("Page.navigate",{url:"file://"+path.resolve(html)});
await sleep(2500);
await send("Runtime.evaluate",{expression:"document.fonts.ready",awaitPromise:true});
await sleep(500);
async function shot(t, file){
  if (t!==undefined) await send("Runtime.evaluate",{expression:`window.__setT && window.__setT(${t})`});
  const r = await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true});
  fs.writeFileSync(file, Buffer.from(r.result.data,"base64"));
}
if (mode && fs.existsSync(out) === false && !out.endsWith(".png")) fs.mkdirSync(out,{recursive:true});
if (out.endsWith(".png")) { await shot(mode!==undefined?+mode:undefined, out); }
else { const n=+mode, f=+fps; for (let i=0;i<n;i++) await shot(i/n, `${out}/f${String(i).padStart(4,"0")}.png`); }
ws.close(); chrome.kill();
process.exit(0);
