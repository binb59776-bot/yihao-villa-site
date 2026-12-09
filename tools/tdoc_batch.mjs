// 批量读取腾讯文档《项目管理记录》，提取面宽/进深/结构/风格/布置
// 用法：node tools/tdoc_batch.mjs <outfile>
import { execSync } from "node:child_process";
import fs from "node:fs";

const TOKEN = execSync(
  'powershell -c "[Environment]::GetEnvironmentVariable(\'TENCENT_DOCS_TOKEN\',\'User\')"',
  { encoding: "utf8" }
).trim();

const DOCS = [
  ["MRLCqMIquEyA", "施工案例-艺豪别墅"],
  ["MlAThpTTUEZp", "诸市崔庄刘总别墅-项目管理记录2025-4"],
  ["MQJNaPWggahH", "遂平王陈项目管理记录"],
  ["MrMipzEPZybC", "平舆桥口曹总项目管理记录"],
  ["MuDTNGptKBht", "上蔡和店魏总项目管理记录"],
  ["MbIxkMgWfDTA", "确山双河孙总项目管理记录"],
  ["MjZMUsPaxAgH", "项目管理记录-平舆李总两层全现浇"],
  ["MJrIucFwsvOx", "徐武花庄屋顶改造-项目管理记录"],
  ["MbEpRoFlgwjz", "项目管理记录北舞渡尚总"],
  ["MDCrCroatjKw", "平舆洼张唐总项目管理记录"],
  ["MrJqAeayqyUm", "项目管理记录-西平出山贾总"],
];

const out = {};
for (const [fileId, title] of DOCS) {
  try {
    const r = await fetch("https://docs.qq.com/openapi/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({
        jsonrpc: "2.0", id: 1, method: "tools/call",
        params: { name: "get_content", arguments: { file_id: fileId } },
      }),
    });
    const t = await r.text();
    let content = t;
    try {
      const d = JSON.parse(t);
      content = (d.result?.structuredContent?.content) || (d.result?.content?.[0]?.text) || t;
    } catch (e) {}
    out[fileId] = { title, content };
    console.log(`✓ ${title}  ${String(content).length} 字符`);
  } catch (e) {
    console.log(`✗ ${title}  ${String(e.message).slice(0, 70)}`);
  }
}
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1), "utf8");
console.log("\nsaved ->", process.argv[2]);
