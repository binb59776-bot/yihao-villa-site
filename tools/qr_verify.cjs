const jsQR=require("jsqr"),{PNG}=require("pngjs"),sharp=require("sharp"),fs=require("fs");
(async()=>{
 const p=process.argv[2];
 for (const sc of [1,2]) {
  const buf = await sharp(p).resize({width: Math.round(fs.statSync(p)? 0:0)||undefined}).ensureAlpha().toBuffer().catch(()=>null);
 }
 let b=await sharp(p).ensureAlpha().toBuffer(); let q=PNG.sync.read(b);
 let r=jsQR(new Uint8Array(q.data),q.width,q.height);
 if(!r||!r.data){ b=await sharp(p).resize({width:1200}).ensureAlpha().toBuffer(); q=PNG.sync.read(b); r=jsQR(new Uint8Array(q.data),q.width,q.height); }
 if(!r||!r.data){ b=await sharp(p).grayscale().threshold(150).ensureAlpha().toBuffer(); q=PNG.sync.read(b); r=jsQR(new Uint8Array(q.data),q.width,q.height); }
 console.log(r&&r.data ? "OK => "+r.data : "FAIL 解不出");
})();
