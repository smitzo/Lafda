// Fails the build when the core bundle (what a first visit must download) grows past its budget.
// Edition chunks load lazily and have their own, separate budget.
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const BUDGET = { coreKb: 150, editionKb: 60 };
const html = readFileSync('dist/index.html', 'utf8');
const core = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
const gz = (file) => gzipSync(readFileSync(`dist/${file}`)).length / 1024;
const coreKb = core.reduce((sum, f) => sum + gz(f), 0);
const lazy = readdirSync('dist/assets').filter((f) => f.endsWith('.js') && !core.includes(`assets/${f}`));
let failed = coreKb > BUDGET.coreKb;
console.log(`core: ${coreKb.toFixed(1)} KB gz (budget ${BUDGET.coreKb})`);
for (const f of lazy) {
  const kb = gz(`assets/${f}`);
  if (kb > BUDGET.editionKb) failed = true;
  console.log(`lazy ${f}: ${kb.toFixed(1)} KB gz (budget ${BUDGET.editionKb})`);
}
if (failed) {
  console.error('Bundle budget exceeded.');
  process.exit(1);
}
