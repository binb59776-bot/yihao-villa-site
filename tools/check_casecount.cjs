// tools/check_casecount.cjs — 闸门：ssot.numbers.caseCount 必须等于案例档案实算的施工套数
// 目的：手写数字与代码实算永远一致，防止改案例后页面数字漂移
const fs = require("fs"), path = require("path");
const dir = path.resolve(__dirname, "..", "src", "content", "cases");
const ssot = JSON.parse(fs.readFileSync(path.resolve(__dirname, "..", "src", "data", "ssot.json"), "utf8"));

const md = fs.readdirSync(dir).filter((x) => x.endsWith(".md"));
let build = 0, design = 0, unknown = 0, buildYearOk = 0;
const g = (t, k) => {
  const m = t.match(new RegExp("^\\s*" + k + ":\\s*\"?([^\"\\n]*)\"?", "m"));
  return m ? m[1].trim() : "";
};
for (const f of md) {
  const t = fs.readFileSync(path.join(dir, f), "utf8").replace(/^\uFEFF/, "");
  const kind = g(t, "kind") || "build";
  const year = g(t, "year");
  if (kind === "design") { design++; continue; }
  if (kind === "unknown") { unknown++; continue; }
  build++;
  if (/^20[12]\d$/.test(year)) buildYearOk++;
}

// 口径说明：对外说「施工 N 套」= kind=build 且有可核年份（Timeline 柱状图同口径）
const real = buildYearOk;
const claim = ssot.numbers?.caseCount;

console.log(`案例档案实算：施工 ${real}（kind=build 且年份合法）／ 总 build ${build} ／ 只设计 ${design} ／ 待核 ${unknown}`);

if (claim === null || claim === undefined) {
  console.log("🟡 ssot.numbers.caseCount 未确认 → 页面不得出现具体套数");
  process.exit(0);
}
if (Number(claim) !== real) {
  console.log(`🔴 SSOT 闸门未通过：ssot.numbers.caseCount=${claim}，但案例档案实算施工 ${real} 套`);
  process.log("   两个数必须一致：手写数字和代码实算不许漂移。改 ssot.json 或改案例档案，二选一。");
  process.exit(1);
}
console.log(`✅ 套数一致：ssot.numbers.caseCount=${claim} = 档案实算 ${real}`);
