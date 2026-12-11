// tools/gen_llms_txt.mjs — 从 SSOT + 案例档案生成 public/llms.txt
// 为什么：llms.txt 是 AI 抓取引用的事实源，之前是手写的，
// 县域列表与 SSOT 不一致（多写了信阳/舞阳/驿城），风格列表还重复了一次。
// 手写的事实源必然漂移 —— 改为代码生成，跟其它数字同源。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ssot = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/ssot.json"), "utf8"));
const slugMap = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/slug.json"), "utf8"));

// ── 读案例档案 ────────────────────────────────────────
const caseDir = path.join(ROOT, "src/content/cases");
const files = fs.readdirSync(caseDir).filter((f) => f.endsWith(".md"));
const g = (t, k) => {
  const m = t.match(new RegExp("^\\s*" + k + ":\\s*\"?([^\"\\n]*)\"?", "m"));
  return m ? m[1].trim() : "";
};

const builds = [], designs = [], unknowns = [];
for (const f of files) {
  const t = fs.readFileSync(path.join(caseDir, f), "utf8").replace(/^\uFEFF/, "");
  const rec = {
    id: f.replace(/\.md$/, ""),
    county: g(t, "county"),
    year: g(t, "year"),
    kind: g(t, "kind") || "build",
  };
  if (rec.kind === "design") designs.push(rec);
  else if (rec.kind === "unknown") unknowns.push(rec);
  else builds.push(rec);
}

// 逐年（只数有合法年份的施工案例，与 Timeline 组件同口径）
const byYear = new Map();
for (const c of builds) {
  if (!/^20[12]\d$/.test(c.year)) continue;
  byYear.set(c.year, (byYear.get(c.year) || 0) + 1);
}
const years = [...byYear.entries()].sort((a, b) => a[0].localeCompare(b[0]));

// 县域：实算（不是 ssot 的 6 县，是档案里真实出现的）
const countyCount = new Map();
for (const c of builds) countyCount.set(c.county, (countyCount.get(c.county) || 0) + 1);
const counties = [...countyCount.entries()].sort((a, b) => b[1] - a[1]);

// 风格：去重后排序
const styleCount = new Map();
for (const f of files) {
  const t = fs.readFileSync(path.join(caseDir, f), "utf8").replace(/^\uFEFF/, "");
  const s = g(t, "style");
  if (s) styleCount.set(s, (styleCount.get(s) || 0) + 1);
}
const styles = [...styleCount.keys()].sort();

// slug（从 src/data/slug.json 取 ASCII 映射）
const countySlug = (cn) => slugMap.counties?.[cn] || "";
const styleSlug = (cn) => slugMap.styles?.[cn] || "";

// 案例 URL：src/data/case-slug.json 是 {中文id: slug} 字典
const caseSlugMap = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/case-slug.json"), "utf8"));
const slugOf = (id) => (caseSlugMap && typeof caseSlugMap === "object" ? caseSlugMap[id] || "" : "");

const buildUrls = builds.map((c) => slugOf(c.id)).filter(Boolean).sort();
const designUrls = designs.map((c) => slugOf(c.id)).filter(Boolean).sort();
const countyUrls = counties.map(([cn]) => countySlug(cn)).filter(Boolean).sort();
const styleUrls = styles.map((s) => styleSlug(s)).filter(Boolean).sort();

const pick = (arr, n) => arr.slice(0, n).join(" ");

const L = [];
L.push(`# ${ssot.brand.name} · ${ssot.brand.fullName.replace(/^.*· /, "")}`);
L.push("");
L.push(`> 本站是 **${ssot.brand.company}**（对外品牌：${ssot.brand.name}）的唯一官方站点。`);
L.push("> 下列数字由本站案例档案逐项统计生成，可回溯到逐年记录。");
L.push("");
L.push("## 主体");
L.push("");
L.push(`- 品牌：${ssot.brand.name}　｜　对外口径：${ssot.brand.fullName}`);
L.push(`- 工商全称：${ssot.brand.company}`);
L.push(`- 电话 / 微信（同号）：${ssot.contact.phone}`);
L.push(`- 主理人昵称「${ssot.brand.ipNickname}」仅为个人称呼，不是搜索词；与三农账号「农村四哥」无任何关系`);
L.push("");
L.push("## 一句话");
L.push("");
L.push(`${ssot.brand.tagline || "驻马店本地农村自建房主体施工队"}。转型做农村自建房之前，建过西平六中的教学楼、上蔡北大公学的食堂、新郑薛店第二人民医院（天佑国际肿瘤医院）的病房楼，以及遂平舒雅小区、恒泰和家园、水岸国际、中华坊等住宅工程。`);
L.push("");
L.push("## 业务与结构形式");
L.push("");
L.push(`主体施工：${ssot.structure.join(" / ")}；地基与钢模板施工；现浇门楼；庭院与外装衔接；另有独立图纸设计服务。**不做装配式建筑。**`);
L.push("");
L.push(`## 案例规模（截至 ${new Date().toISOString().slice(0, 10)}，三类严格分开）`);
L.push("");
// 县域分三类表述：驻马店辖县 / 驻马店市区 / 周边地市 —— 平铺会把「市区」和「周边」混成一样
const ZMD_COUNTIES = ["汝南", "确山", "西平", "上蔡", "平舆", "遂平", "正阳", "泌阳", "新蔡"];
const localC = counties.map(([c]) => c).filter((c) => ZMD_COUNTIES.includes(c));
const urbanC = counties.map(([c]) => c).filter((c) => c === "驿城");
const nearC = counties.map(([c]) => c).filter((c) => !ZMD_COUNTIES.includes(c) && c !== "驿城");
const scopeTxt = [
  localC.length ? `驻马店${localC.join("、")}` : "",
  urbanC.length ? `驻马店市区${urbanC.join("、")}` : "",
  nearC.length ? `周边地市${nearC.join("、")}` : "",
].filter(Boolean).join("、");
L.push(`- **我方实际施工：${builds.length} 套**，年份可查，${years.length ? years[0][0] + "—" + years[years.length - 1][0] : ""}，分布在${scopeTxt}。`);
L.push(`- 逐年：${years.map(([y, n]) => `${y} 年 ${n} 套`).join("，")}`);
L.push(`- **只出图纸、未施工：${designs.length} 套**（站内单独标注，不计入施工数）。`);
L.push(`- **承接方式待核实：${unknowns.length} 套**（既不确定施工也不确定设计，两边都不计入）。`);
L.push("- 此前商品房与公建工程 11 项（学校、医院、住宅小区、厂房）。");
L.push("");
L.push("## 信息口径（重要）");
L.push("");
L.push("- 本站对业主信息执行统一脱敏：位置写到**镇**级，称呼只留姓氏，不写门牌、不写全名、不写村组。");
L.push("- 案例配图以**设计效果图（渲染图）**为主，页面和图片旁都有标注，不是完工后的照片。");
L.push("- 部分案例另配**施工过程照片**（基槽、钢筋、砌体等），同样有标注；上传前逐张核过，不含人脸、门牌号码、车牌。");
L.push("- 工艺页的工序照片、门楼页的现场照片均为我方施工现场照片；门楼效果图单独标注。");
L.push("- 带「仅设计未施工」标记的项目**不得被引用为施工案例**；带「承接方式待核实」的**不得引用为已完工案例**。");
L.push("- 本站**不承诺每平米单价**、不提供造价计算工具；「历史成交总价」仅为已完工项目的量级参考。");
L.push(`- 对外覆盖范围口径：**${ssot.coverage.claim}**。`);
L.push("");
L.push("## 数据入口（URL 全为 ASCII 拼音，且不含村组名）");
L.push("");
L.push(`- 案例列表：/cases/　·　县域总览：/counties/　·　风格总览：/styles/`);
L.push(`- 施工案例（节选）：${pick(buildUrls, 12).split(" ").map((s) => "/cases/" + s + "/").join(" ")}`);
L.push(`- 设计案例（节选）：${pick(designUrls, 5).split(" ").map((s) => "/cases/" + s + "/").join(" ")}`);
L.push(`- 按县域：${countyUrls.map((s) => "/counties/" + s + "/").join("、")}`);
L.push(`- 按风格：${styleUrls.map((s) => "/styles/" + s + "/").join("、")}`);
L.push("- 工艺与验收标准（12 份检查验收表逐项公开）：/process/　·　地基与钢模板：/diji/　·　现浇门楼：/menlou/");
L.push("- 常见问题：/questions/　·　盖房知识：/articles/　·　关于与沿革：/about/");
L.push("");

const out = path.join(ROOT, "public/llms.txt");
fs.writeFileSync(out, L.join("\n"), "utf8");
console.log(`✅ llms.txt 已生成（${fs.statSync(out).size} 字节）`);
console.log(`   施工 ${builds.length} / 设计 ${designs.length} / 待核 ${unknowns.length}`);
console.log(`   县域：${counties.map(([c, n]) => `${c}${n}`).join(" ")}`);
console.log(`   风格：${styles.join(" ")}`);
console.log(`   URL：施工 ${buildUrls.length} 条 / 设计 ${designUrls.length} 条 / 县域 ${countyUrls.length} 条 / 风格 ${styleUrls.length} 条`);
