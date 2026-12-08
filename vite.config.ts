import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const site = "https://wordheist-ten.vercel.app";
const pages = [
  {
    path: "/", link: "Play Word Heist",
    title: "Word Heist – Free Daily Trivia & Word Game",
    description: "Crack seven timed vaults with rare trivia answers and clever words. Bank up to $1,000 per answer and play three heists on your first day.",
  },
  {
    path: "/after-krillion/", link: "After Krillion",
    title: "Finished Krillion? Play Word Heist Between Daily Dives",
    description: "Looking for a game like Krillion? Try a sample Word Heist vault, see which answer pays more, then take on seven timed prompts in the free daily game.",
  },
  {
    path: "/how-to-play/", link: "How to play",
    title: "How to Play Word Heist – Daily Vault Rules & Examples",
    description: "Learn when the 30-second clock starts, what counts as an answer, how clues work and what it takes to earn a Clean Getaway in Word Heist.",
  },
  {
    path: "/rarity-scoring/", link: "How rarity pays",
    title: "How Word Heist Scores Rare Answers – Vault Payouts Explained",
    description: "See why the same answer can earn different amounts in two vaults. Explore real payouts, tied ranks and the rarity numbers in your haul ledger.",
  },
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(page => `  <url><loc>${site}${page.path}</loc></url>`).join("\n")}
</urlset>\n`;
const robots = `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`;
const escape = (s: string) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

export default defineConfig({
  base: "./",
  appType: "mpa",
  build: { rolldownOptions: { input: pages.map(page => "." + page.path + "index.html") } },
  plugins: [react(), {
    name: "word-heist-pages",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const page = pages.find(p => p.path + "index.html" === ctx.path || p.path === ctx.path);
        if (!page) return html;
        const canonical = site + page.path;
        const title = escape(page.title);
        const description = escape(page.description);
        const structured = page.path === "/" ? {
          "@context": "https://schema.org", "@type": "VideoGame", name: "Word Heist",
          url: canonical, description: page.description, inLanguage: "en",
          gamePlatform: "Web browser", genre: ["Trivia", "Word game"], isAccessibleForFree: true,
        } : {
          "@context": "https://schema.org", "@type": "WebPage", name: page.title,
          url: canonical, description: page.description, inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "Word Heist", url: site + "/" },
        };
        const links = pages.map(p => `<a href="${p.path}"${p === page ? ' aria-current="page"' : ""}>${p.link}</a>`).join("\n");
        return html.replace("<!-- page-head -->", `
          <title>${title}</title>
          <meta name="description" content="${description}">
          <link rel="canonical" href="${canonical}">
          <link rel="icon" href="/favicon.svg" type="image/svg+xml">
          <meta property="og:site_name" content="Word Heist">
          <meta property="og:type" content="website">
          <meta property="og:title" content="${title}">
          <meta property="og:description" content="${description}">
          <meta property="og:url" content="${canonical}">
          <meta property="og:image" content="${site}/burglar.png">
          <meta property="og:image:alt" content="The Word Heist burglar making a getaway">
          <meta name="twitter:card" content="summary_large_image">
          <script type="application/ld+json">${JSON.stringify(structured)}</script>`)
          .replace("<!-- guide-header -->", '<header class="guide-head"><a href="/">Word Heist<span>.</span></a><a href="/">Play today’s heist →</a></header>')
          .replace("<!-- site-footer -->", `<div class="sheet"><footer class="site-footer"><span>The Puzzle Press</span><nav aria-label="Word Heist pages">${links}</nav></footer></div>`);
      },
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap });
      this.emitFile({ type: "asset", fileName: "robots.txt", source: robots });
    },
  }],
});
