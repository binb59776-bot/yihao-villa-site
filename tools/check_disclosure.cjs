// tools/check_disclosure.cjs — 位置粒度闸门
// disclosure=town/county 时：未确认到镇级的地名、以及 owner 里的村组残留，
// 一律不得出现在页面正文、URL、canonical、sitemap、llms.txt 里。
const fs = require("fs"), path = require("path");
const D = path.resolve(process.argv[2] || "dist");
const ssot = JSON.parse(fs.readFileSync("src/data/ssot.json", "utf8"));
const level = ["village", "town", "county"].includes(ssot.disclosure) ? ssot.disclosure : "town";
if (level === "village") { console.log("PASS disclosure=village（允许写到村组），跳过"); process.exit(0); }

const CD = "src/content/cases";
const banned = new Map();
for (const f of fs.readdirSync(CD).filter((x) => x.endsWith(".md"))) {
  const t = fs.readFileSync(path.join(CD, f), "utf8").replace(/^\uFEFF/, "");
  const g = (k) => { const m = t.match(new RegExp("^\\s*" + k + ':\\s*"?([^"\\n]*)"?', "m")); return m ? m[1].trim() : ""; };
  const owner = g("owner"), county = g("county"), place = g("place");
  const ok = g("place_ok") === "true";
  let rest = owner.replace(/\d+$/, "").replace(/([\u4e00-\u9fa5])(总|府)$/, "");
  if (place) rest = rest.split(place).join("");
  if (county) rest = rest.split(county).join("");
  if (rest.length >= 2) banned.set(rest, owner);            // 村组残留
  if (level === "county") { if (place) banned.set(place, owner); }
  else if (place && !ok) banned.set(place, owner);          // 未确认的镇名也当村处理
}
const list = [...banned.keys()].sort((a, b) => b.length - a.length);

const hits = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (!/\.(html|xml|txt|json)$/.test(e.name)) continue;
    const rel = path.relative(D, p).replace(/\\/g, "/");
    const txt = fs.readFileSync(p, "utf8");
    for (const v of list) if (txt.includes(v)) hits.push([rel, v]);
  }
})(D);
console.log(`披露粒度=${level}；受控地名 ${list.length} 个`);
if (!hits.length) { console.log("PASS 未确认地名与村组残留 0 命中（正文+URL 全查）"); process.exit(0); }
const uniq = {};
hits.forEach(([, v]) => { uniq[v] = (uniq[v] || 0) + 1; });
console.log(`FAIL 仍有 ${hits.length} 处泄露，涉及 ${Object.keys(uniq).length} 个地名：`);
Object.entries(uniq).slice(0, 15).forEach(([v, n]) => console.log(`   「${v}」×${n}`));
console.log("   样例: " + hits.slice(0, 5).map((h) => h[0] + " ← " + h[1]).join(" | "));
process.exit(1);
