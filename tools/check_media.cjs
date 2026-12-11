// tools/check_media.cjs — 闸门：页面里引用的本地图片、视频必须真实存在
// 为什么：2026-12-11 清单里写 /img/xxx-1200.jpg，实际文件是 -1080.jpg（竖图不放大），
// 构建照样通过，上线后是破图。图片清单是脚本生成的，靠人眼核对不住，交给机器查。
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const DIST = path.resolve(process.argv[2] || path.join(ROOT, "dist"));

if (!fs.existsSync(DIST)) {
  console.log("🔴 找不到构建目录：" + DIST);
  process.exit(1);
}
const FILES = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".html")) FILES.push(p);
  }
})(DIST);

// 只查站内 /img/ 与 /media/ 开头的地址；外链不查
const REF = /(?:src|poster|href)\s*=\s*"((?:\/img\/|\/media\/)[^"#?]+)"|srcset\s*=\s*"\/img\/([^" ,]+)/g;
const missing = new Map(); // 地址 → [页面...]
let count = 0;
for (const f of FILES) {
  const raw = fs.readFileSync(f, "utf8");
  const rel = path.relative(DIST, f).replace(/\\/g, "/");
  let m;
  while ((m = REF.exec(raw))) {
    const url = m[1] || "/img/" + m[2];
    count++;
    if (fs.existsSync(path.join(DIST, url))) continue;
    if (!missing.has(url)) missing.set(url, []);
    const pages = missing.get(url);
    if (pages.length < 3) pages.push(rel);
  }
}
// 多出的反斜杠/中文路径在这里也会现形（文件名对不上就是不存在）
if (missing.size) {
  console.log(`🔴 媒体文件闸门未通过：${missing.size} 个地址找不到文件（共查 ${count} 处引用）`);
  for (const [url, pages] of [...missing].slice(0, 30)) console.log(`  · ${url}　← ${pages.join("，")}`);
  process.exit(1);
}
console.log(`PASS 媒体文件齐全（${FILES.length} 页，${count} 处站内图片/视频引用全部有对应文件）`);
