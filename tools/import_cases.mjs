// tools/import_cases.mjs  —  cases/md/*.md  ->  src/content/cases/*.md
// 只读源目录。默认全部 draft:true（未认领照片不发布）。打印可疑字段清单。
import fs from "node:fs";
import path from "node:path";
const SRC = "E:/code/_OB/3-输出/别墅艺豪-官网/_继承自旧项目/旧双网站归档/案例底稿";
const OUT = "E:/code/yihao-villa-site/src/content/cases";
fs.mkdirSync(OUT, { recursive: true });
const pick = (t, k) => { const m = t.match(new RegExp("\\*\\*" + k + "\\*\\*：(.*)")); return m ? m[1].trim() : ""; };
const clean = (v) => (v || "").replace(/^进深[：:]\s*/, "").replace(/[，,]\s*$/, "").replace(/\s+/g, "").replace(/m$/i, "");
let n = 0, warn = [];
for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith(".md") && !x.startsWith("_"))) {
  const raw = fs.readFileSync(path.join(SRC, f), "utf8").replace(/^\uFEFF/, "");
  const stem = f.replace(/\.md$/, "");
  const [county = "", ownerFull = ""] = stem.split("-");
  const name = (raw.match(/^#\s+(.+)$/m) || [, ""])[1].replace(/（.*?）/g, "").trim();
  const wd = clean(pick(raw, "进深"));                 // 「16.7，11」= 面宽，进深
  const dim = wd.match(/([\d.]+)\D+([\d.]+)/);
  const width = dim ? dim[1] : "";
  const depth = dim ? dim[2] : "";
  const faceRaw = clean(pick(raw, "面宽"));
  const videos = [...raw.matchAll(/(基础|主体|完工|完成)[^\n]*?(https:\/\/v\.douyin\.com\/[\w-]+)/g)]
    .map((m) => ({ label: m[1], douyin: m[2] }));
  const features = (pick(raw, "特点") || "").split(/[；;]/).map((x) => x.trim()).filter(Boolean);
  const fields = {
    county, owner: name || stem, year: pick(raw, "年份"), structure: pick(raw, "结构形式"),
    style: pick(raw, "风格"), layout: pick(raw, "户型"), width, depth,
  };
  if (!width || !depth) warn.push(`${f}: 尺寸解析失败（原文 进深="${wd}"）`);
  if (faceRaw && faceRaw !== wd && !/\d/.test(faceRaw)) warn.push(`${f}: 面宽字段是串行文本 "${faceRaw.slice(0, 24)}"`);
  if (name !== stem.replace(/^[^-]+-/, "")) warn.push(`${f}: 标题 "${name}" 与文件名不一致，请核对`);
  const fm = {
    title: `${county}${name}｜${fields.structure || "结构待定"} · ${fields.style || "风格待定"}`,
    description: `${county}农村自建房案例${name ? "（" + name + "）" : ""}，${fields.structure || ""} ${fields.style || ""}${width ? " 面宽" + width + "m" : ""}${depth ? " 进深" + depth + "m" : ""}。艺豪别墅施工。`,
    county, owner: name, structure: fields.structure, style: fields.style,
    layout: fields.layout, width, depth, year: fields.year, features,
    videos, photos: [], claimed: false, draft: true,
  };
  const body = raw.replace(/^# .*\n/, "").replace(/^## 备注[\s\S]*$/m, "").trim();
  const y = (o) => Object.entries(o).filter(([, v]) => v !== "" && v != null)
    .map(([k, v]) => `  ${k}: ${typeof v === "object" ? JSON.stringify(v) : (typeof v === "string" ? JSON.stringify(v) : v)}`).join("\n");
  fs.writeFileSync(path.join(OUT, stem + ".md"), `---\n${y(fm)}\n---\n\n<!-- 正文来自 cases/md，待王哥复核 -->\n\n${body}\n`, "utf8");
  n++;
}
console.log(`✅ 生成 ${n} 个案例 md → src/content/cases/（全部 draft:true，认领照片后才发布）`);
console.log(`⚠️ 需核对 ${warn.length} 条：`);
warn.slice(0, 25).forEach((w) => console.log("   · " + w));
fs.writeFileSync("tools/_import_warn.txt", warn.join("\n"), "utf8");
