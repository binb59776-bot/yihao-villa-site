// tools/check_llms.cjs — 闸门：dist 里的 llms.txt 必须与 ssot/案例档案一致
// 为什么：llms.txt 是 AI 抓取引用的事实源，口径错了会被 AI 引用错
// （之前就是手写，县域列表与 SSOT 不一致）。它由 gen_llms_txt.mjs 生成，
// 这里再独立校验一次，防止生成脚本本身出错或被绕过。
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const DIST = path.resolve(process.argv[2] || path.join(ROOT, "dist"));

const ssot = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/ssot.json"), "utf8"));
const caseDir = path.join(ROOT, "src/content/cases");
const files = fs.readdirSync(caseDir).filter((f) => f.endsWith(".md"));
const g = (t, k) => {
  const m = t.match(new RegExp("^\\s*" + k + ":\\s*\"?([^\"\\n]*)\"?", "m"));
  return m ? m[1].trim() : "";
};
let build = 0, design = 0, unknown = 0;
for (const f of files) {
  const t = fs.readFileSync(path.join(caseDir, f), "utf8").replace(/^\uFEFF/, "");
  const k = g(t, "kind") || "build";
  if (k === "design") design++;
  else if (k === "unknown") unknown++;
  else build++;
}

const llmsPath = path.join(DIST, "llms.txt");
if (!fs.existsSync(llmsPath)) {
  console.log("🔴 llms.txt 缺失：GEO 入口文件不存在");
  process.exit(1);
}
const txt = fs.readFileSync(llmsPath, "utf8");

const problems = [];
const expect = (cond, msg) => { if (!cond) problems.push(msg); };

// 施工套数
expect(txt.includes(`我方实际施工：${build} 套`), `施工套数应为 ${build}`);
expect(txt.includes(`只出图纸、未施工：${design} 套`), `设计套数应为 ${design}`);
expect(txt.includes(`承接方式待核实：${unknown} 套`), `待核套数应为 ${unknown}`);
// 电话
expect(txt.includes(ssot.contact.phone), `缺电话 ${ssot.contact.phone}`);
// 主体
expect(txt.includes(ssot.brand.company), `缺工商全称 ${ssot.brand.company}`);
// 覆盖口径
expect(txt.includes(ssot.coverage.claim), `缺覆盖口径「${ssot.coverage.claim}」`);
// 禁词：装配式必须带否定语境
if (/装配式/.test(txt)) {
  const idx = txt.indexOf("装配式");
  const around = txt.slice(Math.max(0, idx - 6), idx + 4);
  expect(/不做/.test(around), `「装配式」出现在 llms.txt 且无否定语境：…${around}…`);
}
// 所有案例 URL 必须带 /cases/ 前缀
const caseUrls = [...txt.matchAll(/\/cases\/[a-z0-9-]+/g)].map((m) => m[0]);
const bare = [...txt.matchAll(/[（、\s]([a-z]+[a-z0-9]{4,})(?=[、\s]|$)/gm)].map((m) => m[1])
  .filter((s) => !["cases", "counties", "styles", "process", "diji", "menlou", "questions", "articles", "about", "ncbs", "top", "www"].includes(s));
expect(bare.length === 0, `疑似漏掉 /cases/ 前缀的 slug：${bare.slice(0, 5).join(", ")}`);

if (problems.length) {
  console.log("🔴 llms.txt 闸门未通过：");
  problems.forEach((p) => console.log("  · " + p));
  process.exit(1);
}
console.log(`✅ llms.txt 与事实源一致（施工 ${build} / 设计 ${design} / 待核 ${unknown}，案例 URL ${caseUrls.length} 条）`);
