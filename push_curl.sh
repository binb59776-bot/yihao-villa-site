#!/bin/bash
# 用 curl 推送（Node fetch 在本机 https 下有 TLS 证书问题，http + curl 已验证可用）
set -e
cd "E:/code/yihao-villa-site"
SITE="www.ncbs.top"
TOKEN="$1"
node tools/push_baidu.mjs > /tmp/_push_list.txt 2>&1 || true
# 生成 URL 清单文件
node -e "
const fs=require('fs'),path=require('path');
const D=path.resolve('dist');
const htmls=fs.readdirSync(D,{recursive:true}).map(String).filter(f=>f.endsWith('.html'));
const urls=[];
for(const h of htmls){let u='/'+h.split(path.sep).join('/').replace(/\/index\.html\$/,'').replace(/\.html\$/,'');
 if(u.includes('/404')||u.includes('/contact'))continue;
 urls.push('https://www.ncbs.top'+(u==='/'?'/':u));}
fs.writeFileSync('C:/Users/Administrator/ego/yihao-check-20261205/urls.txt',[...new Set(urls)].join('\n'));
console.log('URL 数:', new Set(urls).size);
"
U="C:/Users/Administrator/ego/yihao-check-20261205/urls.txt"
echo "=== 推送 ==="
curl -s --max-time 60 -X POST -H "Content-Type: text/plain" --data-binary "@$U" "http://data.zz.baidu.com/urls?site=$SITE&token=$TOKEN"
echo
