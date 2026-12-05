import type { CatalogSource } from "@favo/shared";
import type { ApiConfig } from "../config.js";

export interface CatalogSearchItem {
  source: CatalogSource;
  externalId: string;
  title: string;
  subtitle: string | null;
  year: number | null;
  metadata?: Record<string, unknown>;
}

export interface CatalogSearchResult {
  source: CatalogSource;
  query: string;
  mode: "live" | "stub" | "fallback_manual";
  items: CatalogSearchItem[];
}

export interface CatalogProvider {
  search(source: CatalogSource, query: string): Promise<CatalogSearchResult>;
}

const STUB_DATA: Record<CatalogSource, CatalogSearchItem[]> = {
  scryfall: [
    {
      source: "scryfall",
      externalId: "scryfall-atraxa-praetors-voice",
      title: "Atraxa, Praetors' Voice",
      subtitle: "Legendary Creature — Phyrexian Angel Horror",
      year: 2016,
      metadata: { colors: ["W", "U", "B", "G"] },
    },
    {
      source: "scryfall",
      externalId: "scryfall-krenko-mob-boss",
      title: "Krenko, Mob Boss",
      subtitle: "Legendary Creature — Goblin Warrior",
      year: 2012,
      metadata: { colors: ["R"] },
    },
    {
      source: "scryfall",
      externalId: "scryfall-urza-lord-high-artificer",
      title: "Urza, Lord High Artificer",
      subtitle: "Legendary Creature — Human Artificer",
      year: 2019,
      metadata: { colors: ["U"] },
    },
  ],
  bgg: [
    {
      source: "bgg",
      externalId: "13",
      title: "CATAN",
      subtitle: "Jogo de tabuleiro · estratégia e negociação",
      year: 1995,
    },
    {
      source: "bgg",
      externalId: "266192",
      title: "Wingspan",
      subtitle: "Jogo de tabuleiro · engine building",
      year: 2019,
    },
    {
      source: "bgg",
      externalId: "230802",
      title: "Azul",
      subtitle: "Jogo de tabuleiro · abstrato",
      year: 2017,
    },
  ],
  tmdb: [
    {
      source: "tmdb",
      externalId: "438631",
      title: "Duna",
      subtitle: "Ficção científica · Denis Villeneuve",
      year: 2021,
    },
    {
      source: "tmdb",
      externalId: "496243",
      title: "Parasita",
      subtitle: "Drama / Suspense · Bong Joon-ho",
      year: 2019,
    },
    {
      source: "tmdb",
      externalId: "129",
      title: "A Viagem de Chihiro",
      subtitle: "Animação · Hayao Miyazaki",
      year: 2001,
    },
  ],
  open_library: [
    {
      source: "open_library",
      externalId: "/works/OL45883W",
      title: "Dom Casmurro",
      subtitle: "Machado de Assis",
      year: 1899,
      metadata: { author: "Machado de Assis", pages: 256 },
    },
    {
      source: "open_library",
      externalId: "/works/OL893415W",
      title: "Duna",
      subtitle: "Frank Herbert",
      year: 1965,
      metadata: { author: "Frank Herbert", pages: 680 },
    },
    {
      source: "open_library",
      externalId: "/works/OL262758W",
      title: "A Mão Esquerda da Escuridão",
      subtitle: "Ursula K. Le Guin",
      year: 1969,
      metadata: { author: "Ursula K. Le Guin", pages: 304 },
    },
  ],
};

export class StubCatalogProvider implements CatalogProvider {
  async search(source: CatalogSource, query: string): Promise<CatalogSearchResult> {
    const q = query.trim().toLowerCase();
    const matches = STUB_DATA[source].filter(
      (item) =>
        item.title.toLowerCase().includes(q) || (item.subtitle?.toLowerCase().includes(q) ?? false),
    );
    const items =
      matches.length > 0
        ? matches
        : [
            {
              source,
              externalId: `${source}-manual-${q.replace(/[^a-z0-9]+/g, "-").slice(0, 32)}`,
              title: query.trim(),
              subtitle: "Sugestão offline / cadastro manual",
              year: null,
            },
          ];

    return { source, query: query.trim(), mode: "stub", items };
  }
}

export class LiveCatalogProvider implements CatalogProvider {
  constructor(private readonly tmdbApiKey: string | null) {}

  async search(source: CatalogSource, query: string): Promise<CatalogSearchResult> {
    const q = query.trim();
    try {
      const items = await this.fetchLive(source, q);
      return { source, query: q, mode: "live", items };
    } catch {
      // Fallback 100% manual/offline garantido pelo ADR 004.
      return { source, query: q, mode: "fallback_manual", items: [] };
    }
  }

  private async fetchLive(source: CatalogSource, query: string): Promise<CatalogSearchItem[]> {
    const signal = AbortSignal.timeout(4000);
    const encoded = encodeURIComponent(query);

    if (source === "scryfall") {
      const res = await fetch(`https://api.scryfall.com/cards/search?q=${encoded}`, {
        headers: { accept: "application/json" },
        signal,
      });
      if (!res.ok) return [];
      const data = (await res.json()) as {
        data?: Array<{
          id: string;
          name: string;
          type_line?: string;
          released_at?: string;
          color_identity?: string[];
        }>;
      };
      return (data.data ?? []).slice(0, 8).map((card) => ({
        source: "scryfall",
        externalId: card.id,
        title: card.name,
        subtitle: card.type_line ?? null,
        year: card.released_at ? Number(card.released_at.slice(0, 4)) || null : null,
        metadata: { colors: card.color_identity ?? [] },
      }));
    }

    if (source === "open_library") {
      const res = await fetch(`https://openlibrary.org/search.json?q=${encoded}&limit=8`, {
        headers: { accept: "application/json" },
        signal,
      });
      if (!res.ok) return [];
      const data = (await res.json()) as {
        docs?: Array<{
          key: string;
          title: string;
          author_name?: string[];
          first_publish_year?: number;
          number_of_pages_median?: number;
        }>;
      };
      return (data.docs ?? []).slice(0, 8).map((doc) => ({
        source: "open_library",
        externalId: doc.key,
        title: doc.title,
        subtitle: doc.author_name?.[0] ?? null,
        year: doc.first_publish_year ?? null,
        metadata: {
          author: doc.author_name?.[0] ?? null,
          pages: doc.number_of_pages_median ?? null,
        },
      }));
    }

    if (source === "tmdb") {
      if (!this.tmdbApiKey) {
        throw new Error("tmdb_not_configured");
      }
      const res = await fetch(
        `https://api.themoviedb.org/3/search/movie?query=${encoded}&language=pt-BR`,
        {
          headers: {
            accept: "application/json",
            authorization: `Bearer ${this.tmdbApiKey}`,
          },
          signal,
        },
      );
      if (!res.ok) return [];
      const data = (await res.json()) as {
        results?: Array<{
          id: number;
          title: string;
          original_title?: string;
          release_date?: string;
        }>;
      };
      return (data.results ?? []).slice(0, 8).map((movie) => ({
        source: "tmdb",
        externalId: String(movie.id),
        title: movie.title,
        subtitle:
          movie.original_title && movie.original_title !== movie.title
            ? movie.original_title
            : null,
        year: movie.release_date ? Number(movie.release_date.slice(0, 4)) || null : null,
      }));
    }

    // bgg XML API2
    const res = await fetch(
      `https://boardgamegeek.com/xmlapi2/search?query=${encoded}&type=boardgame`,
      { signal },
    );
    if (!res.ok) return [];
    const xml = await res.text();
    const items: CatalogSearchItem[] = [];
    const itemRegex = /<item[^>]*id="(\d+)"[^>]*>([\s\S]*?)<\/item>/g;
    for (const match of xml.matchAll(itemRegex)) {
      if (items.length >= 8) break;
      const id = match[1];
      const inner = match[2] ?? "";
      const nameMatch = inner.match(/<name[^>]*value="([^"]+)"/);
      const yearMatch = inner.match(/<yearpublished[^>]*value="(\d+)"/);
      if (id && nameMatch?.[1]) {
        items.push({
          source: "bgg",
          externalId: id,
          title: nameMatch[1],
          subtitle: "BoardGameGeek",
          year: yearMatch?.[1] ? Number(yearMatch[1]) : null,
        });
      }
    }
    return items;
  }
}

export function createCatalogProvider(config: ApiConfig): CatalogProvider {
  if (config.catalogProvider === "live") {
    return new LiveCatalogProvider(config.tmdbApiKey);
  }
  return new StubCatalogProvider();
}
