import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// 上线域名在 .env 配：PUBLIC_SITE_URL=https://yihaobieshu.com
const site = process.env.PUBLIC_SITE_URL || "https://yihaobieshu.com";

export default defineConfig({
  site,
  trailingSlash: "never",
  output: "static",
  image: { responsiveStyles: true },
  integrations: [
    sitemap({
      filenameBase: "sitemap",
      // /contact 不索引、也不进 sitemap
      filter: (page) => !page.endsWith("/contact"),
      changefreq: "weekly",
      priority: 0.7,
      lastmod: new Date(),
    }),
  ],
});
