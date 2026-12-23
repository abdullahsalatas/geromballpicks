// Anti-slop gate (CLAUDE.md §1.6 / DESIGN_SYSTEM.md §13.3).
// Scans consumer UI (src/app, src/components) for banned micro-copy.
// Admin surfaces (src/app/admin, src/components/admin) and API routes are
// operator-only and exempt from the middot/eyebrow rules, never from the
// trust-pill phrases. Comments are ignored.
import fs from "node:fs";
import path from "node:path";

const ROOTS = ["src/app", "src/components"];
const OPERATOR = [/src\/app\/admin\//, /src\/components\/admin\//, /src\/app\/api\//];
const RULES = [
  { re: /·/, label: "middot chain", operatorOk: true },
  { re: /0% PAID/i, label: "0% PAID UGC pill" },
  { re: /Composite Score/i, label: "Composite Score on consumer UI" },
  { re: /akun organik/i, label: "akun organik tail" },
  { re: /TOP PICK/, label: "TOP PICK eyebrow" },
  { re: /ANTI-BUZZER\s*·/i, label: "mono eyebrow chain" },
  { re: /✓/, label: "check-glyph trust pill", operatorOk: true },
];

const files = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(tsx?|css|mdx?)$/.test(e.name) && !/\.test\.ts$/.test(e.name)) files.push(p);
  }
};
ROOTS.forEach(walk);

const hits = [];
for (const file of files) {
  const operator = OPERATOR.some((re) => re.test(file));
  fs.readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, "").replace(/\/\*.*?\*\//g, "").replace(/^\s*\*.*$/, "");
    for (const rule of RULES) {
      if (operator && rule.operatorOk) continue;
      if (rule.re.test(code)) hits.push(`${file}:${i + 1}  [${rule.label}]  ${line.trim()}`);
    }
  });
}

if (hits.length) {
  console.error(`Anti-slop: ${hits.length} hit(s)\n` + hits.join("\n"));
  process.exit(1);
}
console.log(`Anti-slop: 0 hits across ${files.length} consumer UI files.`);
