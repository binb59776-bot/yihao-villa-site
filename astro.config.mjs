import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// 上线域名在 .env 配：PUBLIC_SITE_URL=https://www.ncbs.top
const site = process.env.PUBLIC_SITE_URL || "https://www.ncbs.top";

export default defineConfig({
  site,
  // 统一带尾斜杠：/cases/ 。服务器对 /cases 会 301 到 /cases/，站内直接写 /cases/ 就不用多跳一次。
  trailingSlash: "always",
  output: "static",
  image: { responsiveStyles: true },
  integrations: [
    sitemap({
      filenameBase: "sitemap",
      // /contact 不索引、也不进 sitemap（带不带尾斜杠都排除）
      filter: (page) => !/\/contact\/?$/.test(page),
      changefreq: "weekly",
      priority: 0.7,
      lastmod: new Date(),
    }),
  ],
});
