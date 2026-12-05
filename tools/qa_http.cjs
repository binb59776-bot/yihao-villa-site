const http=require("http"),fs=require("fs"),path=require("path");
const {chromium}=require("E:/code/_OB/3-输出/别墅与地基-双网站/prod-v1/node_modules/playwright");
const D=path.resolve("dist");
const MT={".html":"text/html; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml",".xml":"application/xml",".txt":"text/plain; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".json":"application/json",".ico":"image/x-icon",".woff2":"font/woff2"};
const srv=http.createServer((q,s)=>{
 let u=decodeURIComponent(q.url.split("?")[0]), f=path.join(D,u);
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){
   const c=[f+".html",path.join(f,"index.html")].find(x=>fs.existsSync(x));
   if(c){ f=c; }
   else{
     // 目标不存在 → 必须回 404，否则下面的「死链 0」恒为真，这个闸门形同虚设
     const e404=path.join(D,"404.html");
     s.writeHead(404,{"Content-Type":MT[".html"]});
     return fs.existsSync(e404)?fs.createReadStream(e404).pipe(s):s.end("404");
   }
 }
 s.writeHead(200,{"Content-Type":MT[path.extname(f).toLowerCase()]||"application/octet-stream"});
 fs.createReadStream(f).pipe(s);
});
(async()=>{
 await new Promise(r=>srv.listen(0,"127.0.0.1",r));
 const base="http://127.0.0.1:"+srv.address().port;
 const pages=[...fs.readdirSync(D,{recursive:true})].filter(f=>String(f).endsWith(".html")).map(String);
 const b=await chromium.launch(); const dead=new Set(); let issues=0;
 // 自检：CSS 必须真的被应用，否则后面所有布局判断都是假的
 {const cp=await b.newPage();await cp.goto(base+"/index.html",{waitUntil:"load"});
  const ok=await cp.evaluate(()=>getComputedStyle(document.body).backgroundColor!=="rgba(0, 0, 0, 0)");
  await cp.close();
  if(!ok){console.log("🔴 CSS 未生效（MIME 或路径问题），本次布局结论不可信");await b.close();srv.close();process.exit(2);}
  console.log("✅ CSS 生效自检通过");}
 for(const vp of [["移动",390,844],["桌面",1280,800]]){
  for(const rel of pages){
   const p=await b.newPage({viewport:{width:vp[1],height:vp[2]}});
   const errs=[],reqfail=[];
   p.on("pageerror",e=>errs.push(String(e).slice(0,70)));
   p.on("response",r=>{if(r.status()>=400)reqfail.push(r.url().replace(base,"")+" "+r.status())});
   await p.goto(base+"/"+rel.replace(/\\/g,"/"),{waitUntil:"load"});
   await p.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0);await new Promise(r=>setTimeout(r,350))});
   const r=await p.evaluate(()=>({
     h1:document.querySelectorAll("h1").length,
     desc:(document.querySelector('meta[name=description]')||{}).content||"",
     ovf:(document.documentElement.scrollWidth>window.innerWidth+1),sw:document.documentElement.scrollWidth,iw:window.innerWidth,
     ld:[...document.querySelectorAll('script[type="application/ld+json"]')].map(s=>{try{return JSON.parse(s.textContent)["@type"]}catch(e){return "BAD"}}),
     links:[...new Set([...document.querySelectorAll('a[href^="/"]')].map(a=>a.getAttribute("href")))],
     noalt:[...document.images].filter(i=>!i.alt).length,
     w:document.body.scrollHeight}));
   const bad=[];
   if(errs.length) bad.push("JS:"+errs[0]);
   if(reqfail.length) bad.push("资源404:"+reqfail[0]);
   if(r.h1!==1) bad.push("H1="+r.h1);
   if(!r.desc) bad.push("无description");
   if(r.ovf) bad.push("横向溢出 sw=" + r.sw + " iw=" + r.iw);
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
