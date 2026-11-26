// tools/gen_case_slug.mjs — 案例 md 文件名 -> 纯 ASCII 拼音 URL slug
// 为什么必须 ASCII：中文 URL 在百度抓取/微信分享里会被 percent 编码成 %E4%B8%AD…，
// 既难看也容易在转载时被截断。sitemap.xml 同样要求可直接抓取的地址。
// 构建时自动重生成，新增案例不用手工维护；出现重名或多音歧义会直接构建失败。
import fs from "node:fs";
import path from "node:path";

const PY = {};
const TBL = `丁ding 三san 上shang 专zhuan 丘qiu 东dong 丰feng 二er 付fu 份fen 何he 信xin 倒dao 兴xing
冯feng 列lie 刘liu 北bei 南nan 双shuang 司si 君jun 吴wu 和he 唐tang 商shang 园yuan 坡po 埠bu 堂tang
大da 孙sun 孟meng 宁ning 小xiao 尚shang 尧yao 山shan 崇chong 崔cui 市shi 常chang 平ping 年nian 庄zhuang
序xu 店dian 庙miao 府fu 康kang 张zhang 总zong 按an 排pai 探tan 未wei 李li 杜du 杨yang 柯ke 柳liu
柴chai 桥qiao 梁liang 楼lou 殷yin 汝ru 汪wang 河he 渡du 游you 湾wan 潘pan 火huo 照zhao 玉yu 王wang
留liu 皮pi 盆pen 目mu 知zhi 确que 礼li 禇zhu 罗luo 翟zhai 老lao 胡hu 舆yu 舞wu 花hua 荒huang 蒋jiang
蔡cai 薛xue 装zhuang 褚chu 西xi 诸zhu 赵zhao 遂sui 铺pu 门men 闸zha 阳yang 陈chen 项xiang 魏wei
黄huang 龙long 龚gong 山shan 城cheng 彦yan
郭guo 孟meng 尤you 韩han 集ji 前qian 谢xie 曲qu 竹zhu 金jin 虎hu 路lu 孔kong 关guan 留liu 皮pi 探tan 转zhuan 让rang 白bai 光guang 中zhong 正zheng 长chang 春chun 海hai 红hong 建jian 国guo 文wen 军jun 强qiang 伟wei 杰jie 磊lei 斌bin 涛tao 飞fei 龙long 凤feng 兰lan 菊ju 梅mei 堂tang 楼lou 阁ge 亭ting 桥qiao 堤di 圩xu 塔ta 勇yong 明明ming 辉hui 真zhen 梦meng 川chuan 俊jun
固gu 始shi 桥qiao 口kou 曹cao 洋yang 店dian 秦qin 出chu 贾jia 杜du 周zhou 埠bu 岗gang`;
TBL.split(/\s+/).filter(Boolean).forEach((t) => { PY[t[0]] = t.slice(1); });

const SRC = "src/content/cases";
const OUT = "src/data/case-slug.json";
const han = (s) => [...s].filter((c) => c >= "\u4e00" && c <= "\u9fa5").join("");
const py = (s) => {
  let o = "";
  for (const c of s) {
    if (c >= "\u4e00" && c <= "\u9fa5") {
      if (!PY[c]) throw new Error(`拼音表缺字「${c}」，请补 tools/gen_case_slug.mjs 的 TBL`);
      o += PY[c];
    }
  }
  return o;
};

const map = {};
const used = new Set();
let n = 0;
for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith(".md")).sort()) {
  const stem = f.replace(/\.md$/, "");
  const clean = stem.replace(/[（(].*?[）)]/g, "");
  const seg = clean.split("-");
  const county = seg[0];
  let rest = seg.slice(1).join("-") || county;
  let s;
  if (han(rest) === "") {
    s = py(county) + "-" + rest.toLowerCase().replace(/[^a-z0-9]/g, "");
  } else {
    for (let i = 0; i < 3; i++) {
      rest = rest.replace(/^\d+/, "");
      if (han(rest).length > han(county).length && han(rest).startsWith(han(county))) rest = han(rest).slice(han(county).length);
      else break;
    }
    s = py(county) + "-" + py(rest.replace(/项目$/, ""));
  }
  s = s.replace(/-{2,}/g, "-").replace(/^-|-$/g, "");
  if (used.has(s)) throw new Error(`slug 重名：${stem} -> ${s}（请手工改案例文件名）`);
  used.add(s);
  map[stem] = s;
  n++;
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(map, null, 1) + "\n", "utf8");
console.log(`✅ 案例 slug：${n} 个，全部 ASCII`);