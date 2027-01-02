/* Runs on Vercel at deploy time. Shrinks and scrambles every file in /assets/*.js so visitors cannot read it easily.
   Safe: if anything fails the original file is left as it is and the deploy still works. */
const fs = require('fs'), path = require('path');
let terser = null;
try { terser = require('terser'); } catch (e) { console.log('terser not installed, skipping'); process.exit(0); }
function walk(d) { let o = []; for (const f of fs.readdirSync(d)) { const p = path.join(d, f); const s = fs.statSync(p); if (s.isDirectory()) o = o.concat(walk(p)); else if (/\.js$/.test(f)) o.push(p); } return o; }
(async () => {
  const root = path.join(__dirname, 'assets'); if (!fs.existsSync(root)) return;
  let ok = 0, bad = 0;
  for (const f of walk(root)) {
    try {
      const src = fs.readFileSync(f, 'utf8');
      const r = await terser.minify(src, { compress: { passes: 1 }, mangle: { toplevel: false }, format: { comments: false } });
      if (r && r.code && r.code.length > 50) { fs.writeFileSync(f, r.code); ok++; } else bad++;
    } catch (e) { bad++; console.log('skipped', path.basename(f), String(e.message).slice(0, 80)); }
  }
  console.log('minified', ok, 'skipped', bad);
})().catch(() => process.exit(0));
