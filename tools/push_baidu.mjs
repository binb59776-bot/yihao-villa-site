// tools/push_baidu.mjs — 百度主动推送（普通收录 API）
// 用法：BAIDU_TOKEN=xxx node tools/push_baidu.mjs [dist]
// token 从 百度站长平台 → 普通收录 → 主动推送 → 推送地址 取得
// 不传 token 时只打印待推送 URL 清单，不发请求。
import fs from "node:fs";
import path from "node:path";

const DIST = path.resolve(process.argv[2] || "dist");
const SITE = process.env.PUBLIC_SITE_URL || "https://www.ncbs.top";
const TOKEN = process.env.BAIDU_TOKEN || "";

const htmls = fs.readdirSync(DIST, { recursive: true }).map(String).filter(f => f.endsWith(".html"));
const urls = [];
for (const h of htmls) {
  let u = "/" + h.split(path.sep).join("/");
  u = u.replace(/\/index\.html$/, "").replace(/\.html$/, "");
  // 与站内地址格式保持一致：目录页带尾斜杠
  const full = SITE + (u === "" ? "/" : u + "/");
  if (full.endsWith("/404")) continue;          // 404 不推
  if (full.includes("/contact")) continue;      // contact 已 noindex
  urls.push(full);
}
const unique = [...new Set(urls)];
console.log(`待推送 URL: ${unique.length} 条（站点 ${SITE}）`);

if (!TOKEN) {
  console.log("\n未设置 BAIDU_TOKEN，只打印清单。");
  console.log("获取方式：百度站长平台 → 普通收录 → 主动推送 → 推送地址（形如 http://data.zz.baidu.com/urls?site=xxx&token=yyy）");
  console.log("推送命令： BAIDU_TOKEN=yyy node tools/push_baidu.mjs");
  process.exit(0);
}

const API = `http://data.zz.baidu.com/urls?site=${encodeURIComponent(SITE)}&token=${TOKEN}`;
const res = await fetch(API, {
  method: "POST",
  headers: { "Content-Type": "text/plain" },
  body: unique.join("\n"),
});
const body = await res.text();
console.log(`\n推送响应 HTTP ${res.status}`);
console.log(body);
if (!/remain|success/i.test(body)) {
  console.log("\n⚠️ 响应异常，请检查 token 与域名是否已在百度站长平台验证。");
  process.exit(1);
}
