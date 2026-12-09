// 腾讯文档 MCP 客户端（直连 API）
// 用法：node tools/tdoc_mcp.mjs <tool_name> '<json_args>' [outfile]
import { execSync } from "node:child_process";
import fs from "node:fs";

const TOKEN = execSync(
  'powershell -c "[Environment]::GetEnvironmentVariable(\'TENCENT_DOCS_TOKEN\',\'User\')"',
  { encoding: "utf8" }
).trim();

const tool = process.argv[2];
const args = JSON.parse(process.argv[3] || "{}");
const outFile = process.argv[4];

const r = await fetch("https://docs.qq.com/openapi/mcp", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN}` },
  body: JSON.stringify({
    jsonrpc: "2.0", id: 1, method: "tools/call",
    params: { name: tool, arguments: args },
  }),
});
const t = await r.text();
if (outFile) {
  fs.writeFileSync(outFile, t, "utf8");
  console.log("saved ->", outFile, t.length, "bytes");
} else {
  console.log(t.slice(0, 3000));
}
