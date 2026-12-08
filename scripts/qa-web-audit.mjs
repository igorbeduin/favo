import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { gzipSync } from "node:zlib";

const distDir = join(process.cwd(), "apps", "web", "dist");
if (!existsSync(distDir)) {
  console.error("apps/web/dist não encontrado. Execute `npm run build` antes de `npm run qa:web`.");
  process.exit(1);
}

const errors = [];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...walk(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

const allFiles = walk(distDir);
const htmlFiles = allFiles.filter((f) => f.endsWith(".html"));

if (htmlFiles.length < 15) {
  errors.push(`Esperava ao menos 15 páginas HTML geradas; encontrei ${htmlFiles.length}.`);
}

// 1. Verificar assets obrigatórios de SEO/PWA
for (const reqFile of [
  "robots.txt",
  "sitemap.xml",
  "favicon.svg",
  "og-favo.png",
  "site.webmanifest",
  "_headers",
]) {
  if (!existsSync(join(distDir, reqFile))) {
    errors.push(`Arquivo público obrigatório ausente no dist: ${reqFile}`);
  }
}

// 2. Validar sitemap.xml e robots.txt
const robots = readFileSync(join(distDir, "robots.txt"), "utf8");
if (!robots.includes("Sitemap:") || !robots.includes("Disallow: /app")) {
  errors.push("robots.txt precisa declarar Sitemap e Disallow: /app");
}

const sitemap = readFileSync(join(distDir, "sitemap.xml"), "utf8");
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (sitemapUrls.length < 15) {
  errors.push(`sitemap.xml deveria listar ao menos 15 URLs públicas; listou ${sitemapUrls.length}`);
}
if (sitemap.includes("/app") || sitemap.includes("/curadoria")) {
  errors.push("sitemap.xml não pode incluir rotas privadas/noindex (/app ou /curadoria)");
}

// 3. Validar cada HTML (SEO, Schema.org JSON-LD, acessibilidade básica e zero client JS nas páginas públicas)
for (const file of htmlFiles) {
  const rel = relative(distDir, file);
  const html = readFileSync(file, "utf8");
  const isNoIndexPage =
    rel.startsWith("app/") || rel.startsWith("curadoria/") || rel.startsWith("prototipo/");

  if (!/<html[^>]+lang="(pt-BR|en)"/.test(html)) {
    errors.push(`[${rel}] atributo lang ausente em <html>`);
  }
  if (!/<title>[^<]{5,120}<\/title>/.test(html)) {
    errors.push(`[${rel}] <title> ausente ou fora do tamanho recomendado`);
  }
  const descMatch = html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/);
  if (!descMatch || descMatch[1].length < 40 || descMatch[1].length > 180) {
    errors.push(`[${rel}] meta description ausente ou fora da faixa 40–180 chars`);
  }
  if (!/<link[^>]+rel="canonical"[^>]+href="https:\/\//.test(html)) {
    errors.push(`[${rel}] link rel="canonical" ausente`);
  }
  if (!/<meta[^>]+property="og:image"[^>]+og-favo\.png/.test(html)) {
    errors.push(`[${rel}] og:image ausente`);
  }
  const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1Count !== 1) {
    errors.push(`[${rel}] deve conter exatamente 1 <h1> (encontrados: ${h1Count})`);
  }
  if (!html.includes('href="#main-content"') || !html.includes('id="main-content"')) {
    errors.push(`[${rel}] skip-link #main-content ausente`);
  }

  if (isNoIndexPage) {
    if (!html.includes('content="noindex, nofollow"')) {
      errors.push(`[${rel}] página privada/curadoria precisa de meta robots noindex`);
    }
  } else {
    if (html.includes("noindex")) {
      errors.push(`[${rel}] página pública não deveria conter noindex`);
    }
    // JSON-LD válido em todas as páginas públicas
    const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    if (!ldMatch) {
      errors.push(`[${rel}] Schema.org JSON-LD ausente`);
    } else {
      try {
        JSON.parse(ldMatch[1]);
      } catch {
        errors.push(`[${rel}] Schema.org JSON-LD inválido`);
      }
    }
    // Páginas públicas de SEO devem manter ZERO módulos JS empacotados do Vite
    if (/<script[^>]+src="\/_astro\/[^"]+\.js"/.test(html)) {
      errors.push(`[${rel}] página pública de SEO não deve carregar bundle JS client`);
    }
  }
}

// 4. Orçamento de bundle client JS (<= 15 kB gzip para /app)
const jsFiles = allFiles.filter((f) => f.endsWith(".js"));
const bundleReport = [];
for (const file of jsFiles) {
  const buf = readFileSync(file);
  const gzBytes = gzipSync(buf).length;
  const rel = relative(distDir, file);
  bundleReport.push({ file: rel, rawBytes: buf.length, gzipBytes: gzBytes });
  if (gzBytes > 15 * 1024) {
    errors.push(
      `Bundle client ${rel} excedeu o orçamento de 15 kB gzip (${(gzBytes / 1024).toFixed(2)} kB gzip)`,
    );
  }
}

if (errors.length > 0) {
  console.error("Falhas na auditoria QA Web (SEO/Performance/A11y):");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `QA Web OK: ${htmlFiles.length} páginas HTML auditadas, ${sitemapUrls.length} URLs no sitemap.xml, ${bundleReport.length} bundle(s) JS dentro do orçamento.`,
);
for (const b of bundleReport) {
  console.log(
    `  - ${b.file}: ${(b.rawBytes / 1024).toFixed(2)} kB raw / ${(b.gzipBytes / 1024).toFixed(2)} kB gzip`,
  );
}
