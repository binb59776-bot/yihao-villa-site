// src/content.config.ts — Astro 7 Content Layer
import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const common = {
  title: z.string(),
  description: z.string().optional(),
  draft: z.boolean().default(false),
  updated: z.date().optional(),
};

const cases = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/cases" }),
  schema: z.object({
    ...common,
    county: z.string(),
    place: z.string().optional(),   // 档案里的地名（镇或村，原文照抄）
    place_ok: z.boolean().default(false), // 王哥确认过是镇/乡级，才允许在 town 粒度显示
    owner: z.string(),            // 脱敏称呼，如「魏总」，禁止真名全名
    style: z.string().optional(),
    structure: z.string().optional(),
    floors: z.string().optional(),
    width: z.string().optional(),   // 面宽
    depth: z.string().optional(),   // 进深
    bay: z.string().optional(),     // 开间
    kind: z.enum(["build", "design", "unknown"]).default("build"),   // build=我方施工，design=只出图纸设计
    year: z.string().optional(),      // 完工年份（来自《施工案例》档案，缺表示未核实）
    startMonth: z.string().optional(),
    endMonth: z.string().optional(),
    layout: z.string().optional(),
    features: z.array(z.string()).default([]),
    videos: z.array(z.object({ label: z.string(), douyin: z.string().optional(), local: z.string().optional() })).default([]),
    photos: z.array(z.string()).default([]),
    photoKind: z.enum(["render", "real"]).default("render"),  // render=效果图（不声称实拍）
    priceWan: z.string().optional(),
    noteSameOwner: z.string().optional(),        // 历史成交总价（万元），只有能对上凭据的才填
    claimed: z.boolean().default(false),   // 未认领照片的案例不上线
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
  }),
});

const articles = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/articles" }),
  schema: z.object({ ...common, primary: z.string().optional(), county: z.string().optional(), tags: z.array(z.string()).default([]) }),
});

const questions = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/questions" }),
  schema: z.object({ ...common, group: z.string().default("通用"), county: z.string().optional() }),
});

export const collections = { cases, articles, questions };

