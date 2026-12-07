// tools/gen_counties.cjs — 从案例档案实算「已证实案例县域」，写回 ssot.json
// 为什么：verifiedCounties 之前是手写的 6 个县，而档案实算有 9 个
// （多了信阳3/舞阳1/驿城1，都是《施工案例》档案里的真实记录）。
// 手写的清单必然漂移 —— 改为代码实算，与「数字全部由代码从案例档案实算」的铁律一致。
// 同时保留 zeroCaseCounties（明确没有案例的县）供人工维护，因为那是「我们没去过」的事实。
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const SSOT = path.join(ROOT, "src/data/ssot.json");
const CASE_DIR = path.join(ROOT, "src/content/cases");

const ssot = JSON.parse(fs.readFileSync(SSOT, "utf8"));
const files = fs.readdirSync(CASE_DIR).filter((f) => f.endsWith(".md"));

const g = (t, k) => {
  const m = t.match(new RegExp("^\\s*" + k + ":\\s*\"?([^\"\\n]*)\"?", "m"));
  return m ? m[1].trim() : "";
};

const counties = new Map();   // county -> count（只数 kind=build 且有合法年份）
for (const f of files) {
  const t = fs.readFileSync(path.join(CASE_DIR, f), "utf8").replace(/^\uFEFF/, "");
  const kind = g(t, "kind") || "build";
  if (kind !== "build") continue;                       // 只出图纸/待核 不算已证实施工
  if (!/^20[12]\d$/.test(g(t, "year"))) continue;      // 年份不可核的不算
  const c = g(t, "county");
  if (!c) continue;
  counties.set(c, (counties.get(c) || 0) + 1);
}

const real = [...counties.keys()].sort();
const old = ssot.coverage.verifiedCounties || [];
const added = real.filter((c) => !old.includes(c));
const removed = old.filter((c) => !real.includes(c));

// 驻马店辖县（9 个县区中除市区驿城外）+ 市区单独算
// 驻马店下辖：汝南/确山/西平/上蔡/平舆/遂平/正阳/泌阳/新蔡（8 县）+ 驿城区（市区）
const ZMD_COUNTIES = ["汝南", "确山", "西平", "上蔡", "平舆", "遂平", "正阳", "泌阳", "新蔡"];
const local = real.filter((c) => ZMD_COUNTIES.includes(c));       // 驻马店辖县
const urban = real.filter((c) => c === "驿城");                   // 驻马店市区
const nearby = real.filter((c) => !ZMD_COUNTIES.includes(c) && c !== "驿城"); // 周边地市

// 写回
const ordered = [...counties.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c);
ssot.coverage.verifiedCounties = local;                       // 驻马店辖县（有案例的）
ssot.coverage.urbanDistricts = urban;                         // 驻马店市区（有案例的）
ssot.coverage.nearbyCities = nearby;                          // 周边地市（有案例的）
ssot.coverage.outsideCities = nearby.map((c) => {
  const places = [...new Set(files.filter((f) => {
    const t = fs.readFileSync(path.join(CASE_DIR, f), "utf8").replace(/^﻿/, "");
    const k = g(t, "kind") || "build";
    return k === "build" && /^20[12]\d$/.test(g(t, "year")) && g(t, "county") === c;
  }).map((f) => g(fs.readFileSync(path.join(CASE_DIR, f), "utf8").replace(/^﻿/, ""), "place")).filter(Boolean))];
  return places.length ? `${c}（${places.join("/")}）` : c;
});
ssot.coverage._verifiedCounties_status =
  `代码实算（tools/gen_counties.cjs）：驻马店辖县 ${local.length} 个 + 市区 ${urban.length} 个 + 周边地市 ${nearby.length} 个，` +
  `全部为有可核年份的施工案例。` +
  (added.length ? ` 2026-12-07 修正：原手写 6 县漏了 ${added.join("、")}。` : "") +
  " zeroCaseCounties 为「我们明确没去过」的县，人工维护。";
fs.writeFileSync(SSOT, JSON.stringify(ssot, null, 2) + "\n", "utf8");

console.log(`✅ 驻马店辖县（${local.length}）: ${local.join("、")}`);
console.log(`✅ 驻马店市区（${urban.length}）: ${urban.join("、")}`);
console.log(`✅ 周边地市（${nearby.length}）: ${nearby.join("、")}`);
console.log(`   outsideCities 明细: ${ssot.coverage.outsideCities.join("、")}`);
if (added.length) console.log(`   新增: ${added.join("、")}`);
if (removed.length) console.log(`   ⚠️ 移除: ${removed.join("、")}`);
const zero = ssot.coverage.zeroCaseCounties || [];
const clash = zero.filter((z) => real.includes(z));
if (clash.length) console.log(`   🔴 与 zeroCaseCounties 冲突: ${clash.join("、")}`);
else if (zero.length) console.log(`   zeroCaseCounties 无冲突: ${zero.join("、")}`);
