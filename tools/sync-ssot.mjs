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

// ── 待确认清单（仅构建日志可见，不会渲染到任何页面）───────────────────
// 口径：只读 ssot.json 里真实存在的键；「键不存在」≠「未确认」，单列 ⚪ 说明，避免误报。
// 单方造价是已定红线（numbers.pricePerSqm 恒为 null），不进待确认清单。
{
  const pend = [];
  const info = [];
  const isBlank = (v) => v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length);
  const push = (label, v, why) => { if (isBlank(v)) pend.push(why ? label + " —— " + why : label); };
  push("一句话定位（brand.tagline）", J.brand?.tagline, J.brand?._tagline_status);
  push("门店地址对外写法（contact.address）", J.contact?.address, J.contact?._address_status);
  push("覆盖范围对外口径（coverage.claim）", J.coverage?.claim, J.coverage?._claim_status);
  push("从业年数对外口径（numbers.years）", J.numbers?.years);
  push("累计交付套数对外口径（numbers.caseCount，页面现按案例实算）", J.numbers?.caseCount);
  push("质保年限（numbers.warrantyYears）", J.numbers?.warrantyYears, "需合同依据后才写");
  if (!("creditCode" in (J.brand ?? {}))) info.push("营业执照统一社会信用代码：ssot.json 还没有 brand.creditCode 字段（属未定义，不是待确认），备案或页脚要用时再加");

  const caseDir = "src/content/cases";
  const md = fs.readdirSync(caseDir).filter((x) => x.endsWith(".md"));
  let placePending = 0;
  const unknownList = [];
  for (const x of md) {
    const t = fs.readFileSync(caseDir + "/" + x, "utf8");
    if (!/^\s*place_ok:\s*true/m.test(t)) placePending++;
    if (/^\s*kind:\s*"?unknown"?/m.test(t)) unknownList.push(x.replace(/\.md$/, ""));
  }
  if (placePending) info.push("地名待勾：" + placePending + "/" + md.length + " 套 → E:\\code\\_OB\\3-输出\\别墅艺豪-官网\\tools\\地名确认表_请王哥勾_2026-11-26.csv");
  if (unknownList.length) info.push("归类待核：" + unknownList.length + " 套 kind=unknown（" + unknownList.join("、") + "），不计入施工套数、不进首页柱状图");

  if (pend.length || info.length) console.log("\n📋 构建日志专用（页面上看不到）：");
  pend.forEach((p) => console.log("   🟡 待确认 " + p));
  info.forEach((p) => console.log("   ⚪ " + p));
  if (!pend.length && !info.length) console.log("\n✅ 无待确认项");
}
