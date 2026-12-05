import { USE_CASE_SLUG_PAIRS } from "@favo/shared";
import type { APIRoute } from "astro";

export const prerender = true;

interface SitemapEntry {
  loc: string;
  ptAlt?: string;
  enAlt?: string;
  priority: string;
}

export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() ?? "https://favo.igorbeduin.com").replace(/\/$/, "");

  const entries: SitemapEntry[] = [
    { loc: `${base}/`, ptAlt: `${base}/`, enAlt: `${base}/en/`, priority: "1.0" },
    { loc: `${base}/en/`, ptAlt: `${base}/`, enAlt: `${base}/en/`, priority: "0.9" },
    { loc: `${base}/grupos/`, priority: "0.8" },
  ];

  for (const pair of USE_CASE_SLUG_PAIRS) {
    const ptUrl = `${base}/casos/${pair.ptSlug}/`;
    const enUrl = `${base}/en/cases/${pair.enSlug}/`;
    entries.push({ loc: ptUrl, ptAlt: ptUrl, enAlt: enUrl, priority: "0.85" });
    entries.push({ loc: enUrl, ptAlt: ptUrl, enAlt: enUrl, priority: "0.8" });
  }

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries.map((e) => {
      const alts = [
        e.ptAlt ? `    <xhtml:link rel="alternate" hreflang="pt-BR" href="${e.ptAlt}" />` : "",
        e.enAlt ? `    <xhtml:link rel="alternate" hreflang="en" href="${e.enAlt}" />` : "",
        e.ptAlt ? `    <xhtml:link rel="alternate" hreflang="x-default" href="${e.ptAlt}" />` : "",
      ].filter(Boolean);
      return [
        "  <url>",
        `    <loc>${e.loc}</loc>`,
        ...alts,
        `    <priority>${e.priority}</priority>`,
        "  </url>",
      ].join("\n");
    }),
    "</urlset>",
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "content-type": "application/xml; charset=utf-8" },
  });
};
