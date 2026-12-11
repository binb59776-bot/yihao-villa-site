// tools/check_truthful.cjs — 真实性闸门（命中即构建失败）
// 为什么要有这个：站上只用效果图，一旦哪天文案里漏出「实拍/实景」，就是虚假宣传；
// 王哥也明确过「网站不显示合同」。这两条靠人记不住，交给机器守。
// 2026-12-11 起口径：案例页以效果图为主，另可配「施工过程照片」（已过隐私检查）；
// 所以案例页仍禁用下面 CASE_FORBID 里的「实拍/实景」类字眼，施工过程照只写成「施工过程照片」。
const fs = require("fs"), path = require("path");
const D = path.resolve(process.argv[2] || "dist");
const FILES = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".html")) FILES.push(p);
  }
})(D);

// 声称是实拍的字眼（允许出现在「不是实拍」「实拍在微信里发」这类否定/引导句里，所以带上下文判断）
const CLAIM = [
  [/实景照片|完工实景|施工实拍图|实拍照片|实景相册/g, "声称实拍"],
  [/本公司施工实拍/g, "声称本站有实拍"],
];
const NEG = /(不是|并非|不属于|未|没|只在微信|不在公网|不放|索取)/;
// 站上目前只有效果图，所以案例页里这些词一律禁，不给「上下文豁免」的口子
const CASE_FORBID = [/施工实拍/, /实景照片/, /完工实景/, /实拍照片/, /实景相册/];

let bad = [];
for (const f of FILES) {
  const rel = path.relative(D, f).replace(/\\/g, "/");
  const raw = fs.readFileSync(f, "utf8");
  let txt = raw.replace(/<[^>]+>/g, "");
  // 只审正文：页脚里那句「施工实拍我们只在微信里发」是否定句，不该被当成声称
  const mMain = raw.match(/<main[\s\S]*?<\/main>/);
  if (mMain) txt = mMain[0].replace(/<[^>]+>/g, "");
  for (const [re, why] of CLAIM) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(txt))) {
      const around = txt.slice(Math.max(0, m.index - 8), m.index + m[0].length + 6);
      if (!NEG.test(around)) bad.push([rel, why, around.replace(/\s+/g, "")]);
    }
  }
  for (const re of CASE_FORBID) {
    if (/^cases\//.test(rel) && re.test(txt)) bad.push([rel, "案例页声称实拍（现在全站只有效果图）", String(txt.match(re)[0])]);
  }
  // 只设计未施工的案例，正文里不许出现「我方施工/施工实测/艺豪别墅施工」这类声明
  if (/^cases\//.test(rel) && /仅设计未施工|只出图纸/.test(txt)) {
    for (const re of [/本公司施工/, /我方施工\s*\d/, /施工实测值/, /艺豪别墅施工。/]) {
      if (re.test(txt)) bad.push([rel, "设计案例页声称施工", String(txt.match(re)[0])]);
    }
  }
  // 案例页不许出现「合同」
  if (/^cases\//.test(rel) && /合同/.test(txt)) bad.push([rel, "案例页出现「合同」", ""]);
  // 案例页有图就必须标注图片性质（效果图 / 施工过程照片 都算标注）
  if (/^cases\//.test(rel) && /<img \/?>|<img[^>]*src="\/img\/cases\//.test(raw) && !/效果图|实拍|施工过程照片/.test(txt))
    bad.push([rel, "案例图缺性质标注", ""]);
  // 用同风格示意图占位时，必须写明「非本户」——否则等于拿别人的房子冒充本户
  if (/^cases\//.test(rel) && /src="\/img\/styles\//.test(raw) && !/非本户|不是这一户|同风格示意/.test(txt))
    bad.push([rel, "同风格示意图缺「非本户」标注", ""]);
}
// URL 必须全 ASCII
const nonAscii = FILES.map((f) => path.relative(D, f).replace(/\\/g, "/")).filter((r) => /[^\x00-\x7f]/.test(r));
if (nonAscii.length) bad.push(["站点结构", "存在非 ASCII 的 HTML 路径", nonAscii.slice(0, 4).join(",")]);

if (!bad.length) { console.log(`PASS 真实性闸门通过（扫了 ${FILES.length} 页）`); process.exit(0); }
console.log(`FAIL 真实性闸门 ${bad.length} 处：`);
bad.slice(0, 25).forEach((b) => console.log(`  [${b[1]}] ${b[0]}  ${b[2] ? "…「" + b[2].slice(0, 40) + "」…" : ""}`));
process.exit(1);