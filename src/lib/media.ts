// src/lib/media.ts — 案例配图的唯一出口
// 三份清单由 tools/build_site_media.py 生成，页面不直接读 public/img 目录：
//   case-renders.json  各户设计效果图（渲染图，非交付实拍）
//   case-site.json     各户施工过程照（已逐张过隐私检查：无门牌、人脸、车牌）
//   case-clips.json    各户短视频（点击才加载）
import rendersJson from "../data/case-renders.json";
import siteJson from "../data/case-site.json";
import clipsJson from "../data/case-clips.json";
import mediaJson from "../data/site-media.json";

type AnyCase = { id: string; data?: { photos?: string[]; kind?: string } };
type SitePhoto = { src: string; thumb: string; caption: string };
type Clip = { src: string; poster: string; size: number; dur: number };
export type MenlouImage = { src: string; thumb: string; caption: string; kind: "photo" | "render" };

const R = rendersJson as unknown as Record<string, string[]>;
const S = siteJson as unknown as Record<string, SitePhoto[]>;
const C = clipsJson as unknown as Record<string, Clip>;
const M = mediaJson as unknown as { process: { src: string; caption: string; when: string }[]; menlou: MenlouImage[] };

/** 本户自己的效果图路径（不带 /img/ 前缀） */
export const rendersOf = (id: string): string[] => R[id] || [];
/** 本户施工过程照 */
export const sitePhotosOf = (id: string): SitePhoto[] => S[id] || [];
/** 本户短视频 */
export const clipOf = (id: string): Clip | null => C[id] || null;
/** 案例卡片用图：优先档案里的 photos，其次效果图；都没有返回 null */
export function cardImage(c: AnyCase): string | null {
  const p = c.data?.photos?.[0];
  if (p) return `/img/${p.replace(".jpg", "-720.jpg")}`;
  const r = rendersOf(c.id)[0];
  return r ? `/img/${r.replace("-1200.webp", "-720.jpg")}` : null;
}
/** 详情页图集用的效果图（第一张大图，其余 720） */
export const galleryRenders = (id: string): string[] => rendersOf(id).map((r) => `/img/${r}`);
/** 工艺页七道工序照 */
export const processPhotos = () => M.process;
/** 门楼页图片 */
export const menlouImages = () => M.menlou;
