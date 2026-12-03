// src/lib/place.ts — 全站唯一的「位置与称呼」出口
// 粒度开关：src/data/ssot.json → disclosure: "village" | "town" | "county"
// 规则：只有 place_ok=true（王哥确认过是镇/乡级）的地名才允许出现在 town 粒度，
//       未确认的一律退到「县 + 姓氏」，宁可少写，不可把村当镇泄露。
import ssot from "../data/ssot.json";

export type Place = { county?: string; place?: string; place_ok?: boolean; owner?: string };
const ALLOWED = ["village", "town", "county"] as const;
export const disclosureLevel: string = ALLOWED.includes(ssot.disclosure as any) ? ssot.disclosure : "town";

// 同一业主多栋时，owner 尾部带编号（如「张楼张总2」）。必须先去掉编号再匹配
// 「X总/X府」，否则锚点匹配不到会把整串当称呼，和镇名拼起来就成了「张楼张楼张总」。
const CN = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
const bareOwner = (owner?: string) => (owner || "").replace(/\s+/g, "").replace(/\d+\s*$/, "");
export function surnameLabel(owner?: string): string {
  const o = bareOwner(owner);
  const m = /([\u4e00-\u9fa5])(总|府)$/.exec(o);
  return m ? m[1] + m[2] : o || "业主";
}
/** 同业主多栋的序号后缀，如「（第二栋）」；只有一栋时返回空串 */
export function ordinalOf(owner?: string): string {
  const m = /\d+\s*$/.exec((owner || "").trim());
  if (!m) return "";
  const n = parseInt(m[0], 10);
  return n >= 2 && n <= 10 ? "（第" + CN[n] + "栋）" : "";
}
/** 确认到镇级的地名，没确认就返回空 */
export function townOf(c: Place): string {
  return c.place_ok ? (c.place || "").trim() : "";
}
/** owner 里剩下的村组段（最敏感，town/county 粒度下绝不允许出现在页面上） */
export function villageOf(c: Place): string {
  let rest = bareOwner(c.owner).replace(/[\u4e00-\u9fa5](总|府)$/, "");
  if (c.place) rest = rest.replace(c.place, "");
  if (c.county) rest = rest.replace(c.county, "");
  return rest.trim();
}
export function displayName(c: Place): string {
  const sur = surnameLabel(c.owner) + ordinalOf(c.owner);
  if (disclosureLevel === "village") return (c.owner || "").trim() || sur;
  if (disclosureLevel === "town") { const tn = townOf(c); return tn ? tn + sur : sur; }
  return sur;
}
export function placeLine(c: Place): string {
  if (disclosureLevel === "village") return (c.county || "") + ((c.owner || "").trim());
  if (disclosureLevel === "town") return (c.county || "") + townOf(c);
  return c.county || "";
}
export function locationRows(c: Place): [string, string][] {
  const out: [string, string][] = [];
  if (c.county) out.push(["所在县", c.county]);
  if (disclosureLevel === "village") {
    if (c.place) out.push(["镇/乡", c.place]);
    const v = villageOf(c); if (v) out.push(["村组", v]);
  } else if (disclosureLevel === "town") {
    const tn = townOf(c); if (tn) out.push(["所在镇", tn]);
  }
  return out;
}
