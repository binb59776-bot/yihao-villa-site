// tools/make_wechat_card.mjs — 生成「微信直接转发」用长图
// 为什么需要：微信客户端可能拦 ncbs.top（腾讯安全网关），客户在微信里点不开。
// 这条路完全不经服务器 —— 把站点内容截图 + 微信二维码拼成一张 PNG，直接发微信。
// 用法：node tools/make_wechat_card.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "file:///E:/code/_OB/3-输出/别墅与地基-双网站/prod-v1/node_modules/playwright/index.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "..", "_OB", "3-输出", "别墅艺豪-官网", "tools", "微信转发图");
const SITE = "https://www.ncbs.top";
const QR = path.join(ROOT, "public", "img", "wechat-qr.png");
const QR_B64 = "data:image/png;base64," + fs.readFileSync(QR).toString("base64");

fs.mkdirSync(OUT_DIR, { recursive: true });

// 抓这几屏，拼成一张长图
const SHOTS = [
  { url: "/", name: "01-首页", full: false },
  { url: "/cases/", name: "02-案例列表", full: false },
  { url: "/process/", name: "03-工艺与验收", full: false },
  { url: "/about/", name: "04-关于我们", full: false },
];

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.42(0x18002a2b) NetType/WIFI Language/zh_CN",
});
const page = await ctx.newPage();

const files = [];
for (const s of SHOTS) {
  await page.goto(SITE + s.url, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1500);
  const f = path.join(OUT_DIR, `${s.name}.png`);
  await page.screenshot({ path: f, fullPage: s.full });
  files.push(f);
  console.log("✓", s.name, "→", f);
}
await browser.close();

// 末尾附上微信二维码页
const qrF = path.join(OUT_DIR, "05-加微信.png");
{
  const b2 = await chromium.launch();
  const c2 = await b2.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p2 = await c2.newPage();
  await p2.setContent(`<!doctype html><html><head><meta charset="utf-8">
  <style>body{margin:0;background:#faf7f2;font-family:"PingFang SC","Microsoft YaHei",sans-serif;padding:28px 24px}
  h1{font-size:26px;margin:0 0 6px;color:#1a1a1a}p{font-size:16px;color:#5b564f;margin:0 0 18px;line-height:1.6}
  .qr{width:300px;background:#fff;border:1px solid #e8e0d0;border-radius:12px;padding:16px;margin-bottom:18px}
  img{width:100%;display:block}
  .tip{font-size:13px;color:#9a8f7d;line-height:1.6;margin-top:10px}</style></head><body>
  <h1>加微信看案例</h1>
  <p>微信号 <b>15516672177</b>（电话同号）<br>驻马店艺豪建筑工程管理有限公司 · 艺豪别墅</p>
  <div class="qr"><img src="${QR_B64}"></div>
  <div class="tip">手机上长按上方二维码可保存，再打开微信「扫一扫 → 从相册选」添加。<br>我们不发广告，只发这一户的图纸、尺寸和在建工地实拍。</div>
  </body></html>`);
  await p2.waitForTimeout(800);
  await p2.screenshot({ path: qrF, fullPage: true });
  await b2.close();
  files.push(qrF);
  console.log("✓ 加微信 →", qrF);
}
console.log("\n生成完毕：", OUT_DIR);
