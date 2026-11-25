const jsQR=require("jsqr"),{PNG}=require("pngjs"),sharp=require("sharp");
const SRC="E:/艺豪别墅villa/Logo等农村别墅/微信图片_20261124214030_28_228.png";
const W=950,H=1341;
const boxes=[["全图",0,0,W,H],["中部",0,300,W,820],["检测框",77,338,799,799],["中下",0,360,W,760],["下",0,700,W,641]];
(async()=>{
 for(const [tag,x,y,w,h] of boxes)
  for(const scale of [1,2,3])
   for(const bin of [false,true]){
    let img=sharp(SRC).extract({left:x,top:y,width:w,height:h}).resize({width:Math.round(w*scale)});
    if(bin) img=img.grayscale().threshold(150);
    const b=await img.ensureAlpha().toBuffer(); const p=PNG.sync.read(b);
    const r=jsQR(new Uint8Array(p.data),p.width,p.height);
    if(r&&r.data){console.log("DECODE OK |",tag,"scale",scale,"bin",bin,"=>",r.data.slice(0,90),"|",r.type);process.exit(0);}
   }
 console.log("ALL FAILED");
})().catch(e=>console.log("ERR",e.message));
