const jsQR=require("jsqr"),{PNG}=require("pngjs"),sharp=require("sharp");
const SRC="E:/艺豪别墅villa/Logo等农村别墅/微信图片_20261124214030_28_228.png";
const OUT="E:/code/yihao-villa-site/public/img/wechat-qr.png";
async function tryOne(buf){const p=PNG.sync.read(buf);return jsQR(new Uint8Array(p.data),p.width,p.height);}
async function best(path,boxes){
  for(const b of boxes){
    for(const sc of [1,1.5,2]){
      let img=sharp(path).extract(b).resize({width:Math.round(b.width*sc)});
      let r=await tryOne(await img.ensureAlpha().toBuffer()); if(r&&r.data) return {r,b,sc,bin:false};
      r=await tryOne(await img.grayscale().threshold(150).ensureAlpha().toBuffer()); if(r&&r.data) return {r,b,sc,bin:true};
    }
  } return null;
}
(async()=>{
 const A=await best(SRC,[{left:0,top:300,width:950,height:820},{left:0,top:0,width:950,height:1341}]);
 console.log("源图:",A?A.r.data+"  box="+JSON.stringify(A.b)+" sc="+A.sc+" bin="+A.bin:"FAIL");
 const B=await best(OUT,[{left:0,top:0,width:810,height:810},{left:0,top:0,width:900,height:900}]);
 console.log("成品:",B?B.r.data+"  sc="+B.sc+" bin="+B.bin:"FAIL");
})();
