// src/lib/caseSlug.ts — 案例 URL 一律走拼音 slug（禁止中文进 URL）
// 中文 URL 会被 percent 编码，百度抓取和微信分享都不好；sitemap 里更难看。
import table from "../data/case-slug.json";
const M = table as Record<string, string>;
export function caseSlug(id: string): string {
  const s = M[id];
  if (!s) throw new Error(`case-slug.json 里没有「${id}」，请先跑 node tools/gen_case_slug.mjs`);
  return s;
}