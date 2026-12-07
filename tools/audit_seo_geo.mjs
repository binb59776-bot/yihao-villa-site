// tools/audit_seo_geo.mjs — 独立审查：SEO/GEO/可访问性盲区
// QA 闸门不覆盖的部分：description 质量、h1 唯一性、og 完整、JSON-LD 类型、
// canonical、标题长度、图片 alt 质量、页面字数、内链锚文本、重复标题。
// 用法：node tools/audit_seo_geo.mjs [dist]
import fs from "node:fs";
import path from "node:path";

const DIST = path.resolve(process.argv[2] || "dist");
const htmls = fs.readdirSync(DIST, { recursive: true }).map(String).filter((f) => f.endsWith(".html"));

const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

const rows = [];
const titleMap = new Map();
const descMap = new Map();

for (const rel of htmls) {
  const html = fs.readFileSync(path.join(DIST, rel), "utf8");
  const text = strip(html);
  const url = "/" + rel.split(path.sep).join("/").replace(/\/index\.html$/, "").replace(/\.html$/, "");

  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => strip(m[1]));
  const canonical = (html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1] || "";
  const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => {
    try { const o = JSON.parse(m[1]); return o["@type"]; } catch (e) { return "PARSE_ERROR"; }
  });
  const imgs = [...html.matchAll(/<img\b([^>]*)>/g)].map((m) => m[1]);
  const noAlt = imgs.filter((a) => !/\balt=/.test(a)).length;
  const emptyAlt = imgs.filter((a) => /\balt=""/.test(a)).length;
  const noDim = imgs.filter((a) => !(/\bwidth=/.test(a) && /\bheight=/.test(a))).length;
  const genericAlt = imgs.filter((a) => /\balt="(图片|效果图|img|image|photo)"/i.test(a)).length;
  const noLazy = imgs.filter((a) => !/loading="lazy"/.test(a)).length;

  const ogImg = /property="og:image"/.test(html);
  const ogDesc = /property="og:description"/.test(html);
  const twCard = /name="twitter:card"/.test(html);

  const links = [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ href: m[1], text: strip(m[2]) }));

  if (title) { if (!titleMap.has(title)) titleMap.set(title, []); titleMap.get(title).push(url); }
  if (desc) { if (!descMap.has(desc)) descMap.set(desc, []); descMap.get(desc).push(url); }

  rows.push({
    url, title, titleLen: title.length, desc, descLen: desc.length,
    h1Count: h1s.length, h1: h1s[0] || "", canonical, ld, imgs: imgs.length,
    noAlt, emptyAlt, noDim, genericAlt, noLazy,
    ogImg, ogDesc, twCard, textLen: text.length,
    emptyLinkText: links.filter((l) => !l.text).length,
    links: links.length,
  });
}

console.log(`审查页面数: ${rows.length}\n`);

// ── 问题汇总 ─────────────────────────────────────────────
const issues = { titleTooLong: [], descMissing: [], descTooLong: [], descTooShort: [], h1NotUnique: [], noCanonical: [], missingLd: [], imgNoAlt: [], imgNoDim: [], imgGenericAlt: [], thinContent: [], dupTitle: [], dupDesc: [], emptyAnchor: [] };

for (const r of rows) {
  if (r.titleLen > 60) issues.titleTooLong.push(`${r.url} (${r.titleLen}字)`);
  if (!r.desc) issues.descMissing.push(r.url);
  else if (r.descLen > 120) issues.descTooLong.push(`${r.url} (${r.descLen}字)`);
  else if (r.descLen < 40) issues.descTooShort.push(`${r.url} (${r.descLen}字)`);
  if (r.h1Count !== 1) issues.h1NotUnique.push(`${r.url} (h1×${r.h1Count})`);
  if (!r.canonical) issues.noCanonical.push(r.url);
  if (!r.ld.length) issues.missingLd.push(r.url);
  if (r.noAlt) issues.imgNoAlt.push(`${r.url} ×${r.noAlt}`);
  if (r.noDim) issues.imgNoDim.push(`${r.url} ×${r.noDim}`);
  if (r.genericAlt) issues.imgGenericAlt.push(`${r.url} ×${r.genericAlt}`);
  if (r.textLen < 400 && !r.url.includes("/contact")) issues.thinContent.push(`${r.url} (${r.textLen}字)`);
  if (r.emptyLinkText) issues.emptyAnchor.push(`${r.url} ×${r.emptyLinkText}`);
}

for (const [t, list] of titleMap) if (list.length > 1) issues.dupTitle.push(`「${t}」×${list.length}: ${list.slice(0, 3).join(", ")}`);
for (const [d, list] of descMap) if (list.length > 1) issues.dupDesc.push(`「${d.slice(0, 30)}…」×${list.length}: ${list.slice(0, 3).join(", ")}`);

const report = (name, list) => {
  console.log(`${list.length ? "🔴" : "✅"} ${name}: ${list.length}`);
  list.slice(0, 8).forEach((x) => console.log("   " + x));
  if (list.length > 8) console.log(`   … 另 ${list.length - 8} 条`);
};

report("title 超 60 字（ SERP 会被截断）", issues.titleTooLong);
report("缺 description", issues.descMissing);
report("description 超 120 字", issues.descTooLong);
report("description 不足 40 字", issues.descTooShort);
report("h1 不唯一", issues.h1NotUnique);
report("缺 canonical", issues.noCanonical);
report("缺 JSON-LD", issues.missingLd);
report("图片缺 alt", issues.imgNoAlt);
report("图片缺 width/height（CLS 风险）", issues.imgNoDim);
report("alt 过于笼统", issues.imgGenericAlt);
report("内容过薄（<400字，影响收录与 GEO 引用）", issues.thinContent);
report("空锚文本链接", issues.emptyAnchor);
report("title 重复", issues.dupTitle);
report("description 重复", issues.dupDesc);

// ── 结构化数据类型分布 ───────────────────────────────────
const ldTypes = {};
for (const r of rows) for (const t of r.ld) { const k = Array.isArray(t) ? t.join("+") : t; ldTypes[k] = (ldTypes[k] || 0) + 1; }
console.log("\n📊 JSON-LD 类型分布:");
Object.entries(ldTypes).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log(`   ${k}: ${v}`));

// ── og 覆盖 ─────────────────────────────────────────────
const noOg = rows.filter((r) => !r.ogImg || !r.ogDesc);
console.log(`\n${noOg.length ? "🔴" : "✅"} 缺 og:image / og:description: ${noOg.length}`);
noOg.slice(0, 6).forEach((r) => console.log(`   ${r.url} ogImg=${r.ogImg} ogDesc=${r.ogDesc}`));
const noTw = rows.filter((r) => !r.twCard).length;
console.log(`${noTw ? "🟡" : "✅"} 缺 twitter:card: ${noTw}`);

// ── 内容分布 ─────────────────────────────────────────────
const lens = rows.map((r) => r.textLen).sort((a, b) => a - b);
console.log(`\n📏 正文字数: 中位 ${lens[Math.floor(lens.length / 2)]} ｜ 最短 ${lens[0]} ｜ 最长 ${lens[lens.length - 1]}`);
const thin = rows.filter((r) => r.textLen < 800).sort((a, b) => a.textLen - b.textLen);
console.log(`   不足 800 字的页面: ${thin.length}`);
thin.slice(0, 10).forEach((r) => console.log(`   ${r.url} ${r.textLen}字`));

console.log(`\n📌 结论：共 ${Object.values(issues).reduce((a, b) => a + b.length, 0)} 处问题 + ${noOg.length} 处 og 缺失`);
