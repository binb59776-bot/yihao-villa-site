const http=require("http"),fs=require("fs"),path=require("path");
const {chromium}=require("E:/code/_OB/3-输出/别墅与地基-双网站/prod-v1/node_modules/playwright");
const D=path.resolve("dist");
const MT={".html":"text/html; charset=utf-8",".png":"image/png",".svg":"image/svg+xml",".xml":"application/xml",".txt":"text/plain; charset=utf-8",".jpg":"image/jpeg"};
const srv=http.createServer((q,s)=>{
 let u=decodeURIComponent(q.url.split("?")[0]), f=path.join(D,u);
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){
   const c=[f+".html",path.join(f,"index.html")].find(x=>fs.existsSync(x)); f=c||path.join(D,"404.html");
 }
 s.writeHead(fs.existsSync(f)?200:404,{"Content-Type":MT[path.extname(f).toLowerCase()]||"application/octet-stream"});
 fs.createReadStream(f).pipe(s);
});
(async()=>{
 await new Promise(r=>srv.listen(0,"127.0.0.1",r));
 const base="http://127.0.0.1:"+srv.address().port;
 const pages=[...fs.readdirSync(D,{recursive:true})].filter(f=>String(f).endsWith(".html")).map(String);
 const b=await chromium.launch(); const dead=new Set(); let issues=0;
 for(const vp of [["移动",390,844],["桌面",1280,800]]){
  for(const rel of pages){
   const p=await b.newPage({viewport:{width:vp[1],height:vp[2]}});
   const errs=[],reqfail=[];
   p.on("pageerror",e=>errs.push(String(e).slice(0,70)));
   p.on("response",r=>{if(r.status()>=400)reqfail.push(r.url().replace(base,"")+" "+r.status())});
   await p.goto(base+"/"+rel.replace(/\\/g,"/"),{waitUntil:"load"});
   await p.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0)});
   const r=await p.evaluate(()=>({
     h1:document.querySelectorAll("h1").length,
     desc:(document.querySelector('meta[name=description]')||{}).content||"",
     ov:document.documentElement.scrollWidth>window.innerWidth+1,
     ld:[...document.querySelectorAll('script[type="application/ld+json"]')].map(s=>{try{return JSON.parse(s.textContent)["@type"]}catch(e){return "BAD"}}),
     links:[...new Set([...document.querySelectorAll('a[href^="/"]')].map(a=>a.getAttribute("href")))],
     noalt:[...document.images].filter(i=>!i.alt).length,
     w:document.body.scrollHeight}));
   const bad=[];
   if(errs.length) bad.push("JS:"+errs[0]);
   if(reqfail.length) bad.push("资源404:"+reqfail[0]);
   if(r.h1!==1) bad.push("H1="+r.h1);
   if(!r.desc) bad.push("无description");
   if(r.ov) bad.push("横向溢出");
   if(r.ld.includes("BAD")) bad.push("JSON-LD坏");
   if(r.noalt) bad.push("缺alt×"+r.noalt);
   r.links.forEach(l=>{ if(/[^\x00-\x7F]/.test(l)) dead.add("非ASCII链接 "+l) });
   if(bad.length){issues++;console.log("🔴 ["+vp[0]+"] "+rel+" :: "+bad.join(" | "))}
   if(rel==="index.html"&&vp[0]==="移动") console.log("ℹ️ 首页: 内链"+r.links.length+" JSON-LD["+r.ld.join(",")+"] 高"+r.w+"px");
   await p.close();
  }
 }
 // 内链可达性
 const all=new Set(); const p0=await b.newPage();
 for(const rel of pages){ await p0.goto(base+"/"+rel.replace(/\\/g,"/"),{waitUntil:"domcontentloaded"});
   (await p0.evaluate(()=>[...document.querySelectorAll('a[href^="/"]')].map(a=>a.getAttribute("href")))).forEach(x=>all.add(x.split("#")[0])) }
 const miss=[];
 for(const u of [...all]){ const res=await fetch(base+u); if(res.status>=400) miss.push(u+" → "+res.status) }
 console.log(`\n页面 ${pages.length} ×2视口 ｜ 问题 ${issues} 处 ｜ 唯一内链 ${all.size} 条，其中死链 ${miss.length} 条`);
 miss.slice(0,12).forEach(m=>console.log("  🔗 "+m));
 [...dead].slice(0,8).forEach(d=>console.log("  ⚠️ "+d));
 await b.close(); srv.close();
})();
