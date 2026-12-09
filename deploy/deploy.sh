#!/bin/bash
# 艺豪别墅官网 · 一键部署
# 用法：bash /opt/yihao-deploy/deploy.sh
#
# 为什么用 codeload tarball 而不是 git clone：
#   服务器 git 走 https://github.com 可能被墙（实测 curl codeload.github.com 通，git clone 未验证）。
#   codeload 是 GitHub 官方的 tarball 下载端点，公开仓库免凭据。
#
# 流程：拉源码 → 装依赖 → 构建 → 原子替换 → 重载 nginx
set -euo pipefail

# Node 22（Astro 7 要求 >=22.23.4；dnf 只有 20，Node 22 装在 /usr/local）
export PATH=/usr/local/bin:$PATH
export LANG=C.UTF-8

REPO="binb59776-bot/yihao-villa-site"
BRANCH="main"
SRC="/opt/yihao-src"
SITE="/var/www/ncbs.top/dist"
LOG="/var/log/yihao-deploy.log"

echo "[$(date '+%F %T')] ===== 开始部署 =====" | tee -a "$LOG"

# 1) 拉源码
mkdir -p "$SRC"
TMP=$(mktemp -d)
echo "[$(date '+%F %T')] 拉取源码…" | tee -a "$LOG"
curl -sL --max-time 300 -o "$TMP/src.tar.gz" \
  "https://codeload.github.com/$REPO/tar.gz/refs/heads/$BRANCH"
tar xzf "$TMP/src.tar.gz" -C "$TMP"
# codeload 解出来的目录名是 <repo>-<branch>
EXTRACT=$(find "$TMP" -maxdepth 1 -type d -name "${REPO##*/}-*" | head -1)
if [ -z "$EXTRACT" ]; then echo "解压失败" | tee -a "$LOG"; exit 1; fi

# 保留 node_modules（每次重装很慢），其余全部替换
if [ -d "$SRC/node_modules" ]; then
  rm -rf "$SRC/node_modules.save"
  mv "$SRC/node_modules" "$SRC/node_modules.save"
fi
rm -rf "${SRC:?}"/* 2>/dev/null || true
cp -a "$EXTRACT/." "$SRC/"
if [ -d "$SRC/node_modules.save" ]; then
  mv "$SRC/node_modules.save" "$SRC/node_modules"
fi
rm -rf "$TMP"

# 2) 装依赖（国内镜像）
cd "$SRC"
if [ ! -d node_modules ] || [ package-lock.json -nt node_modules ]; then
  echo "[$(date '+%F %T')] 安装依赖…" | tee -a "$LOG"
  npm ci --no-audit --no-fund 2>&1 | tail -3 | tee -a "$LOG"
fi

# 3) 构建
echo "[$(date '+%F %T')] 构建…" | tee -a "$LOG"
export APPDATA="$SRC/.appdata"
export ASTRO_TELEMETRY_DISABLED=1
npm run build 2>&1 | tail -12 | tee -a "$LOG"

# 4) 原子替换站点目录
if [ ! -f "$SRC/dist/index.html" ]; then echo "构建产物缺失" | tee -a "$LOG"; exit 1; fi
NEW=$(mktemp -d)/dist
cp -a "$SRC/dist" "$NEW"
OLD=$(mktemp -d)/dist-old
if [ -d "$SITE" ]; then mv "$SITE" "$OLD"; fi
mkdir -p "$(dirname "$SITE")"
mv "$NEW" "$SITE"
rm -rf "$OLD" "$(dirname "$NEW")" 2>/dev/null || true

# 5) 重载 nginx
nginx -t 2>&1 | tee -a "$LOG"
systemctl reload nginx
sleep 1

# 6) 自检
# 注意：不能用 `curl --resolve host:443:127.0.0.1 https://127.0.0.1/` —— 那样 SNI 是 127.0.0.1，
# 与证书不匹配，nginx 直接拒（实测恒返回 000）。正确做法是直连 127.0.0.1 的 80 端口
# （裸域 server 块会 301 到 www），或用公网域名自检。
CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 15 "https://www.ncbs.top/" || echo 000)
LOCAL=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "http://127.0.0.1/" || echo 000)
PAGES=$(find "$SITE" -name "*.html" | wc -l)
echo "[$(date '+%F %T')] 完成：公网首页=$CODE 本地=$LOCAL 页面数=$PAGES" | tee -a "$LOG"
if [ "$CODE" != "200" ] && [ "$LOCAL" != "200" ]; then
  echo "首页自检失败（公网与本地都不通）" | tee -a "$LOG"; exit 1
fi
echo "[$(date '+%F %T')] ===== 部署成功 =====" | tee -a "$LOG"
