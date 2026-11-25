# 本地预览 / 构建 / 检查

代码在 `E:\code\yihao-villa-site`（**不放进 Obsidian 库**，避免 node_modules 22 万个文件被索引）。
文档与决策在 `E:\code\_OB\3-输出\艺豪别墅-官网\`。

## 王哥只看一条

**双击 `预览.bat`** → 浏览器自动打开 http://127.0.0.1:4321 → 看到的就是线上效果（手机可用同局域网 IP 访问）。

## 命令（Codex 用）

| 命令 | 作用 |
|---|---|
| `node_modules\.bin\astro.cmd build` | 构建到 `dist/` |
| `node tools\sync-ssot.mjs` | 🔒 **SSOT 闸门**：未确认的数字、硬禁词（装配式）出现即失败 |
| `node tools\check_sensitive.cjs dist` | 🔒 **敏感扫描**：身份证/执照/合同/员工/客户/报价表、本地绝对路径、密钥，命中即失败 |
| `node tools\qa_http.cjs` | 真浏览器体检：JS 错误、404 资源、H1、description、JSON-LD、移动端溢出、死链 |
| `node tools\qr_verify.cjs public\img\wechat-qr.png` | 复验二维码能否被解出 |
| `python tools\build_case_photo_map.py` + `python tools\make_claim_tool.py` | 重新生成对号表与认领工具 |
| `node tools\import_cases.mjs` | 重新导入 48 套案例底稿（只读源目录） |

建议把三道闸门串成一条：`npm run build` 已配好 `sync-ssot → astro build → check_sensitive`。

## 环境变量

`.env`（已 gitignore）：
```
PUBLIC_SITE_URL=https://yihaobieshu.com
```
域名定稿后改这里，sitemap/canonical/JSON-LD 会自动跟随。
