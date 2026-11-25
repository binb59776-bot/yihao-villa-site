// tools/check_sensitive.js — 构建前敏感信息扫描器（命中即 exit 1，构建失败）
// 用法: node tools/check_sensitive.js [目录，默认 ../site]
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", "site"));
const TXT = /\.(html?|mdx?|json|txt|css|js|ts|astro|vue|xml|svg)$/i;

// 1) 绝不允许出现在网站目录里的文件名
const BAD_NAME = ["身份证","驾照","户口","社保卡","营业执照","机构代码","开户许可","转款","转账","打款","银行","卡号","账户",
  "员工","花名册","工资","劳动合同","客户信息","客户名单","通讯录","合同","协议","报价单","报价表","清单报价",
  "流水账","利润盘点","成本核算","材料台账","进销存"];

// 2) 文本内容里绝不允许出现的模式
const BAD_TEXT = [
  ["\\d{17}[\\dXx]", "疑似身份证号（18位）"],
  ["62\\d{14,17}", "疑似银行卡号"],
  ["[0-9A-Z]{18}", "疑似统一社会信用代码"],
  ["艺豪别墅-?法人身份证", "引用敏感文件名"],
  ["[EeFf]:[/\\\\](艺豪别墅villa|video\\+Img)", "泄露本地绝对路径"],
  ["(password|api_key|apikey|secret|token)\\s*[:=]", "疑似密钥"],
  ["1[3-9]\\d{9}[^72177]", "疑似手机号（白名单见 PHONE_OK）"],
].map(([p, why]) => [new RegExp(p), why]);

// 允许出现的手机号（业务公开号码）
const PHONE_OK = ["15516672177"];

// 3) 白名单文件（科普文里合法出现「合同」「报价」等词）
const ALLOW = [/content[\\\/]articles/, /content[\\\/]questions/, /process/, /README/, /check_sensitive/];

const hits = [];
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!["node_modules", ".git", ".astro"].includes(e.name)) walk(p); continue; }
    const rel = path.relative(ROOT, p).replace(/\\/g, "/");
    if (BAD_NAME.some((k) => e.name.includes(k))) hits.push(["敏感文件名", rel, k_in(e.name)]);
    if (!TXT.test(e.name)) continue;
    if (ALLOW.some((r) => r.test(rel))) continue;
    const txt = fs.readFileSync(p, "utf8");
    for (const [re, why] of BAD_TEXT) {
      const m = txt.match(re);
      if (!m) continue;
      if (why.includes("手机号") && PHONE_OK.some((n) => m[0].includes(n))) continue;
      hits.push(["敏感内容", rel, why + " 「" + String(m[0]).slice(0, 26) + "」"]);
    }
  }
}
function k_in(name) { return BAD_NAME.find((k) => name.includes(k)) || ""; }
if (!fs.existsSync(ROOT)) { console.log("[skip] 目录还不存在: " + ROOT); process.exit(0); }
walk(ROOT);
if (!hits.length) { console.log("PASS 敏感扫描通过（0 命中）"); process.exit(0); }
console.log("FAIL 敏感扫描未通过，共 " + hits.length + " 处：");
hits.slice(0, 40).forEach((h) => console.log("  [" + h[0] + "] " + h[1] + "  <- " + h[2]));
console.log("\n处理：把命中的文件/文本移出网站目录。法人证照、合同、员工与客户资料、报价表一律不得上线。");
process.exit(1);
