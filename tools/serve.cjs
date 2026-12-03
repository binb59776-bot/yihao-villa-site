// tools/serve.cjs — 本地预览已构建好的 dist（零依赖，双击 预览.bat 用）
// 注意：这是给人眼看的静态服务器，不是生产部署；dist 目录内容跟上线后完全一致。
const http = require("http"), fs = require("fs"), path = require("path");
// 端口用 8899：AGENTS §5 约定 8888-8899 段，且避开 astro dev 默认占用的 4321
const PORT = Number(process.argv[2] || 8899);
const D = path.resolve(__dirname, "..", "dist");
const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml",
  ".webp": "image/webp", ".ico": "image/x-icon", ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2",
};
if (!fs.existsSync(D)) {
  console.log("还没有 dist，先跑：node tools/gen_case_slug.mjs 然后  astro build");
  process.exit(1);
}
const srv = http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(req.url.split("?")[0]); } catch (e) { p = "/"; }
  let f = path.join(D, p === "/" ? "index.html" : p.replace(/^\/+/, ""));
  if (!f.startsWith(D)) { res.writeHead(403); return res.end("403"); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f) && fs.existsSync(f + ".html")) f += ".html";
  if (!fs.existsSync(f)) {
    const e404 = path.join(D, "404.html");
    if (fs.existsSync(e404)) { res.writeHead(404, { "Content-Type": MIME[".html"] }); return fs.createReadStream(e404).pipe(res); }
    res.writeHead(404); return res.end("404");
  }
  res.writeHead(200, { "Content-Type": MIME[path.extname(f).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(f).pipe(res);
});
srv.listen(PORT, "127.0.0.1", () => console.log("预览已启动 → http://127.0.0.1:" + PORT + "  （Ctrl+C 停）"));