import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";

const site = "https://www.wordheist.fun";
const playerStats = new URL("https://vercel.com/ubejd/wordheist/analytics");
playerStats.searchParams.set("environment", "production");
playerStats.searchParams.set("filter", JSON.stringify({ path: { values: ["/play"], operator: "eq" } }));
// Public IDs from the publisher's AdSense account. The publisher alone enables site verification.
const adClient = process.env.ADSENSE_CLIENT?.trim() ?? "ca-pub-7310786531442805";
// Keep live ad requests out of local development and preview deployments.
const adSlot = process.env.ADSENSE_SLOT?.trim()
  ?? (process.env.VERCEL_ENV === "production" ? "9307240188" : undefined);
if (adClient && !/^ca-pub-\d{16}$/.test(adClient)) throw new Error("Invalid ADSENSE_CLIENT");
if (adSlot && (!adClient || !/^\d{10}$/.test(adSlot))) throw new Error("Invalid AdSense display unit");

const pages = [
  {
    path: "/", link: "Play Word Heist",
    title: "Word Heist – Free Daily Trivia & Word Game",
    description: "Crack seven timed vaults with rare trivia answers and clever words. Bank up to $1,000 per answer and play three heists on your first day.",
  },
  {
    path: "/practice-vault/", link: "Practice vault",
    title: "Word Heist Practice Vault – Try an Untimed Trivia Question",
    description: "Pick a landlocked country in a free practice vault. Reveal its rarity and payout, then try seven timed questions in the daily Word Heist.",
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
  {
    path: "/privacy/", link: "Privacy",
    title: "Privacy & Advertising – Word Heist",
    description: "How Word Heist saves your progress, counts visits and uses Google advertising services.",
  },
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(page => `  <url><loc>${site}${page.path}</loc></url>`).join("\n")}
</urlset>\n`;
const robots = `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`;
const escape = (s: string) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

export default defineConfig({
  base: "/",
  appType: "mpa",
  build: { rolldownOptions: { input: [...pages.map(page => "." + page.path + "index.html"), "./play/index.html"] } },
  plugins: [react(), {
    name: "word-heist-pages",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const playing = ctx.path === "/play/" || ctx.path === "/play/index.html";
        if (playing) html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
        const page = playing ? pages[0] : pages.find(p => p.path + "index.html" === ctx.path || p.path === ctx.path);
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
        const showAds = adClient && adSlot && page.path !== "/privacy/";
        const ad = showAds ? `<aside class="display-ad" aria-label="Advertisement">
          <span>Advertisement</span>
          <ins class="adsbygoogle" style="display:block" data-ad-client="${adClient}" data-ad-slot="${adSlot}" data-ad-format="auto" data-full-width-responsive="true"></ins>
          <script>(window.adsbygoogle = window.adsbygoogle || []).push({});</script>
        </aside>` : "";
        return html.replace("<!-- page-head -->", `
          <title>${title}</title>
          ${playing ? '<meta name="robots" content="noindex, follow">' : ""}
          ${adClient ? `<meta name="google-adsense-account" content="${adClient}">` : ""}
          ${showAds ? `<script async crossorigin="anonymous" src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adClient}"></script>` : ""}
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
          .replace("<!-- site-footer -->", `<div class="sheet">${ad}<footer class="site-footer"><span>The Puzzle Press</span><nav aria-label="Word Heist pages">${links}<a href="${escape(playerStats.href)}" rel="nofollow" aria-label="Owner login for player statistics">Owner login</a></nav></footer></div>`);
      },
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap });
      this.emitFile({ type: "asset", fileName: "robots.txt", source: robots });
      if (adClient) {
        this.emitFile({ type: "asset", fileName: "ads.txt", source: `google.com, ${adClient.slice(3)}, DIRECT, f08c47fec0942fa0\n` });
      }
    },
  }],
});
