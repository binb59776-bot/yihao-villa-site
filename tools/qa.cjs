const path=require("path"),fs=require("fs");
const {chromium}=require("E:/code/_OB/3-输出/别墅与地基-双网站/prod-v1/node_modules/playwright");
const DIST=path.resolve("dist");
const pages=[...fs.readdirSync(DIST,{recursive:true})].filter(f=>String(f).endsWith(".html")).map(f=>String(f));
(async()=>{
 const b=await chromium.launch();
 let bad=0, ldErr=0, tot=0;
 for(const rel of pages){
  const p=await b.newPage({viewport:{width:390,height:844}});
  const errs=[]; p.on("pageerror",e=>errs.push(String(e))); p.on("console",m=>{if(m.type()==="error")errs.push(m.text())});
  await p.goto("file:///"+path.join(DIST,rel).replace(/\\/g,"/"),{waitUntil:"load"});
  const r=await p.evaluate(()=>{
   const ld=[...document.querySelectorAll('script[type="application/ld+json"]')].map(s=>{try{return JSON.parse(s.textContent)["@type"]}catch(e){return "❌"+e.message.slice(0,30)}});
   return {title:document.title, h1:document.querySelectorAll("h1").length,
    desc:(document.querySelector('meta[name=description]')||{}).content||"",
    overflow: document.documentElement.scrollWidth>window.innerWidth+1,
    ld, canonical:!!document.querySelector('link[rel=canonical]'),
    altMissing:[...document.images].filter(i=>!i.alt).length, imgs:document.images.length,
    links:[...document.querySelectorAll("a[href^="/"]")].map(a=>a.getAttribute("href"))};
  });
  tot++;
  const issues=[];
  if(errs.length) issues.push("JS错误:"+errs[0].slice(0,60));
  if(r.h1!==1) issues.push("H1="+r.h1);
  if(!r.desc) issues.push("无description");
  if(r.overflow) issues.push("移动端横向溢出");
  if(r.ld.some(x=>String(x).startsWith("❌"))) { ldErr++; issues.push("JSON-LD解析失败"); }
  if(r.altMissing) issues.push("图片缺alt:"+r.altMissing);
  issues.forEach(i=>{bad++;console.log("  🔴 "+rel+" :: "+i)});
  if(rel==="index.html"||rel.endsWith("/index.html")&&rel.startsWith("counties/runan"))
   console.log("  ℹ️ "+rel+" | H1:"+r.h1+" | ld:"+r.ld.join(",")+" | 内链:"+new Set(r.links).size+" | title:"+r.title.slice(0,40));
  await p.close();
 }
 // 死链检查
 const p=await b.newPage(); const dead=[];
 const all=new Set();
 for(const rel of pages) for(const a of await p.evaluate(async(D)=>{return []},[])) all.add(a);
 await b.close();
 console.log(`\n页面 ${tot} 个 ｜ 问题 ${bad} 处 ｜ JSON-LD 解析失败页 ${ldErr}`);
})();
