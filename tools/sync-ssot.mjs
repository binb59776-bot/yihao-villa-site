// tools/sync-ssot.mjs — 构建前闸门：未确认的数字禁止上线 + 禁用词扫描
import fs from "node:fs";
const J = JSON.parse(fs.readFileSync("src/data/ssot.json", "utf8"));
const bad = [], warn = [];
if (J.numbers.pricePerSqm !== null) bad.push("numbers.pricePerSqm 有值，与「不承诺具体造价」红线冲突");
if (J.coverage.claim && /9\s*县.{0,4}全覆盖/.test(J.coverage.claim)) bad.push("coverage.claim 仍写「9县全覆盖」，案例只支撑 6 县");
if (!J.contact.phone) bad.push("contact.phone 为空");
if (J.contact.address === null) warn.push("门店地址未定稿 → 地图三平台认领先别做");
if (J.brand.tagline === null) warn.push("一句话定位未定稿 → 首页 hero 用兜底文案");
if (J.numbers.caseCount === null) warn.push("累计交付套数未确认 → 页面不得出现具体套数");
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = d + "/" + e.name;
  if (e.isDirectory()) return ["node_modules", "dist", ".astro", ".npm-cache"].includes(e.name) ? [] : walk(p);
  return /\.(astro|md|json|css)$/.test(e.name) ? [p] : [];
});
for (const f of walk("src")) {
  const t = fs.readFileSync(f, "utf8");
  const NEG = /(不做|不用|不提供|不在|非|没有|拒绝|不涉及|排除)\s*$/;
  for (const b of J.bannedHard || []) {
    let i = -1;
    while ((i = t.indexOf(b, i + 1)) !== -1) {
      const before = t.slice(Math.max(0, i - 12), i);
      const after = t.slice(i + b.length, i + b.length + 10);
      if (NEG.test(before) || /(不在|不做|不提供|不涉及|不是|没有|排除)/.test(after)) continue;
      if (f.endsWith("ssot.json")) continue;      // 词表自身
      bad.push(`${f} 出现硬禁词「${b}」：…${t.slice(Math.max(0, i - 18), i + b.length + 12).replace(/\s+/g, " ")}…`);
    }
  }
}
warn.forEach((w) => console.log("  🟡 " + w));
if (bad.length) { console.log("🔴 SSOT 闸门未通过："); bad.forEach((b) => console.log("  · " + b)); process.exit(1); }
console.log(`✅ SSOT 闸门通过 ｜ 已确认：${J.brand.name} / ${J.contact.phone} / 已证实县域 ${J.coverage.verifiedCounties.join("、")}`);
