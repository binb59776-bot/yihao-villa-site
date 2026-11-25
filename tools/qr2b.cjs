const jsQR=require("jsqr"),{PNG}=require("pngjs"),sharp=require("sharp");
(async()=>{
 const p=process.argv[2];
 for(const sc of [1,2]){
  let b=await sharp(p).resize({width:Math.round(950*sc)}).ensureAlpha().toBuffer();
  let q=PNG.sync.read(b); let r=jsQR(new Uint8Array(q.data),q.width,q.height);
  if(r&&r.data){console.log("OK "+r.data);process.exit(0)}
 }
 console.log("FAIL");
})();
