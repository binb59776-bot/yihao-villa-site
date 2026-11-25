const sharp=require("sharp"),{PNG}=require("pngjs"),jsQR=require("jsqr"),fs=require("fs");
const SRC="E:/艺豪别墅villa/Logo等农村别墅/微信图片_20261124214030_28_228.png";
const OUT="E:/code/yihao-villa-site/public/img/wechat-qr.png";
(async()=>{
 // cv2 定位到的码区: x 136-818, y 394-1082
 const q={x:136,y:394,w:682,h:688};
 const side=Math.round(Math.max(q.w,q.h)*1.14);           // 14% 静区
 const cx=q.x+q.w/2, cy=q.y+q.h/2;
 const meta=await sharp(SRC).metadata();
 const left=Math.max(0,Math.round(cx-side/2)), top=Math.max(0,Math.round(cy-side/2));
 const w=Math.min(side, meta.width-left), h=Math.min(side, meta.height-top);
 // 放大到 900 并铺白底静区
 let canvas=900, inner=760;
 let img=sharp(SRC).extract({left,top,width:w,height:h})  .resize({width:inner,height:inner,fit:"contain",background:{r:255,g:255,b:255}})
   .extend({top:Math.round((canvas-inner)/2),left:Math.round((canvas-inner)/2),bottom:Math.round((canvas-inner)/2),right:Math.round((canvas-inner)/2),background:{r:255,g:255,b:255}})
     .resize({width:canvas,height:canvas}).flatten({background:"#ffffff"}).png({quality:95,compressionLevel:9});
 await img.toFile(OUT);
 // 复验：成品文件必须能解出同一串
 const buf=await sharp(OUT).ensureAlpha().toBuffer(); const p=PNG.sync.read(buf);
 const r=jsQR(new Uint8Array(p.data),p.width,p.height);
 console.log("成品尺寸",p.width+"x"+p.height,"体积",(fs.statSync(OUT).size/1024).toFixed(0)+"KB");
 console.log(r&&r.data ? "✅ 成品可解码 => "+r.data : "🔴 成品解不出，需回源图重裁");
})();
