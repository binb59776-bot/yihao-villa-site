import fs from "node:fs";
const ROOT="E:/code/yihao-villa-site";
const skip=new Set(["node_modules",".git","dist",".astro",".npm-cache",".appdata"]);
let n=0;
const walk=(d)=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){
  if(e.isDirectory()){ if(!skip.has(e.name)) walk(d+"/"+e.name); continue; }
  if(!/\.(json|mjs|cjs|js|ts|astro|css|md|mdx|html|txt|svg|yml)$/.test(e.name)) continue;
  const p=d+"/"+e.name; const b=fs.readFileSync(p);
  if(b[0]===0xEF&&b[1]===0xBB&&b[2]===0xBF){ fs.writeFileSync(p,b.slice(3)); n++; }
}};
walk(ROOT); console.log("去 BOM 文件数:",n);
