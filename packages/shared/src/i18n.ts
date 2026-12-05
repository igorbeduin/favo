import type { GroupPreset, Locale } from "./schemas.js";

export interface UseCasePageCopy {
  slug: string;
  preset: GroupPreset;
  title: string;
  metaDescription: string;
  headline: string;
  summary: string;
  highlights: readonly string[];
  beeCaption: string;
}

export interface SiteDictionary {
  brandName: string;
  tagline: string;
  metaTitle: string;
  metaDescription: string;
  navCases: string;
  navHowItWorks: string;
  navCuration: string;
  heroTitle: string;
  heroBody: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  pillarsHeading: string;
  casesHeading: string;
  platformsHeading: string;
  footerNote: string;
  themeToggleLabel: string;
  useCases: readonly UseCasePageCopy[];
}

export const SITE_DICTIONARY: Record<Locale, SiteDictionary> = {
  "pt-BR": {
    brandName: "Favo",
    tagline: "Cada grupo de amigos no seu nicho, com lugar certo e memória viva.",
    metaTitle: "Favo — Encontros entre grupos de amigos com mapas, votação e histórico",
    metaDescription:
      "Marque encontros de Magic, jogos de tabuleiro, cinema, clube do livro, esportes e bares com votação de locais, mapas, atas, notas e módulos por grupo.",
    navCases: "Casos de uso",
    navHowItWorks: "Como funciona",
    navCuration: "Curadoria visual",
    heroTitle: "Marque encontros sem perder o lugar, o placar nem a conversa.",
    heroBody:
      "O Favo reúne seus grupos de amigos em nichos próprios: proponha e vote locais no mapa, guarde notas sobre cada lugar, registre atas, decks, filmes ou livros e leve todo o histórico junto — na Web, no iOS e no Android.",
    heroPrimaryCta: "Explorar casos de uso",
    heroSecondaryCta: "Ver curadoria visual",
    pillarsHeading: "Feito para a rotina real de grupos de amigos",
    casesHeading: "Um favo para cada tipo de encontro",
    platformsHeading: "Web responsiva e apps nativos (iOS e Android)",
    footerNote: "Projeto pessoal real de Igor Beduin em desenvolvimento aberto.",
    themeToggleLabel: "Alternar tema claro e escuro",
    useCases: [
      {
        slug: "magic-the-gathering",
        preset: "magic",
        title: "Organizar jogatina de Magic: The Gathering",
        metaDescription:
          "Marque noites de Magic com votação de loja ou casa, histórico de decks jogados, vencedores e tempos de partida no Favo.",
        headline: "Noites de Magic com histórico de decks, mesas e vencedores",
        summary:
          "Combine a loja ou a casa de um amigo (com endereço privado só para o grupo), registre quem jogou com qual deck, duração das partidas e acompanhe a evolução da mesa ao longo das sessões.",
        highlights: [
          "Locais conhecidos (lojas ou casa de amigo com privacidade de endereço)",
          "Registro de decks por jogador, vencedores e tempos de partida",
          "Autocomplete opcional de cartas/comandantes sem depender de internet",
          "Mesclagem de dois playgroups criando um novo favo com estatísticas unificadas",
        ],
        beeCaption: "Mesa hexagonal com cartas e marcadores de vida",
      },
      {
        slug: "jogos-de-tabuleiro",
        preset: "board_games",
        title: "Organizar jogatina de jogos de tabuleiro",
        metaDescription:
          "Agende encontros de board games, vote o local, registre jogos jogados, pontuações e vencedores de cada sessão.",
        headline: "Jogatinas de tabuleiro com placar e catálogo da turma",
        summary:
          "Saiba quais jogos foram para a mesa em cada encontro, quem venceu, quanto tempo durou e qual bar ou casa tem a melhor mesa para jogos pesados.",
        highlights: [
          "Histórico dos jogos jogados em cada sessão e no acumulado do grupo",
          "Lista de vencedores e notas individuais ou gerais da partida",
          "Notas por local (iluminação, tamanho da mesa, consumo)",
          "Chat dedicado por encontro para combinar quem leva qual caixa",
        ],
        beeCaption: "Tabuleiro hexagonal cercado de peças e dados",
      },
      {
        slug: "clube-do-livro",
        preset: "book_club",
        title: "Organizar clube do livro entre amigos",
        metaDescription:
          "Marque encontros do clube do livro, vote o café ou livraria, salve atas da conversa e avaliações individuais e gerais do livro.",
        headline: "Clube do livro com atas, notas e avaliações por leitura",
        summary:
          "Vote o café ou livraria do mês, escreva suas notas individuais durante a leitura (privadas ou compartilhadas) e guarde a avaliação geral e a ata de cada encontro.",
        highlights: [
          "Avaliação e notas estruturadas por livro lido",
          "Notas pessoais privadas ou compartilhadas por sessão",
          "Ata colaborativa da conversa e arquivos fixados (roteiros, PDFs)",
          "Ranking dos cafés e livrarias favoritos do clube",
        ],
        beeCaption: "Nicho de leitura com livros empilhados e xícara quente",
      },
      {
        slug: "cinema",
        preset: "cinema",
        title: "Marcar cinema com amigos e avaliar filmes",
        metaDescription:
          "Vote o cinema e o filme com o grupo, fixe horários e ingressos no chat e guarde notas e avaliações de cada sessão.",
        headline: "Sessões de cinema com votação de local e diário de filmes",
        summary:
          "Decida rápido qual cinema funciona para todo mundo com votação multi-escolha e construa o histórico de filmes assistidos juntos com notas e comentários.",
        highlights: [
          "Votação multi-escolha de cinemas e locais pós-sessão",
          "Mensagens fixadas para horários, sala e assentos",
          "Notas e avaliação do filme por participante e no grupo",
          "Histórico completo de todas as sessões assistidas",
        ],
        beeCaption: "Sofá aconchegante com tela e pipoca",
      },
      {
        slug: "esportes-e-esports",
        preset: "sports",
        title: "Marcar esportes presenciais e e-sports",
        metaDescription:
          "Organize peladas, quadras, corridas e lobbies de e-sports com confirmação de presença, mapas, placares e histórico.",
        headline: "Esportes presenciais e e-sports sem confusão de presença",
        summary:
          "Confirme quem vai na quadra ou no servidor, compartilhe a rota direta no Waze/Google Maps/Apple Maps e registre times, placares e vencedores.",
        highlights: [
          "Confirmação de presença clara (vou, talvez, não vou)",
          "Atalhos de rota para quadras e parques (Google Maps, Apple Maps e Waze)",
          "Módulo de placares, times e histórico de partidas",
          "Notas por local (estacionamento, vestiário, qualidade da quadra)",
        ],
        beeCaption: "Quadra e arena competitiva em ritmo de jogo",
      },
      {
        slug: "bares-piqueniques-e-eventos",
        preset: "bars",
        title: "Marcar bares, piqueniques, aniversários e reuniões",
        metaDescription:
          "Encontre o bar ideal com votação, lembre onde tem aquele drink, organize piqueniques, aniversários e reuniões com atas.",
        headline: "Bares, piqueniques, aniversários e reuniões com memória de local",
        summary:
          "Nunca mais esqueça qual bar tinha aquele drink excelente ou qual lugar foi ruim da última vez. Organize listas de itens para piqueniques e aniversários ou atas para reuniões.",
        highlights: [
          "Notas persistentes por local ('aqui tem o drink tal', alertas de lugar ruim)",
          "Ranking de lugares mais frequentados geral e por grupo",
          "Checklists de itens para piqueniques e aniversários",
          "Atas colaborativas e anexos fixados para reuniões",
        ],
        beeCaption: "Mesa compartilhada com brinde e mapa aberto",
      },
    ],
  },
  en: {
    brandName: "Favo",
    tagline: "Every friend group in its own cozy cell, with the right place and lasting memory.",
    metaTitle: "Favo — Friend-group meetups with maps, place voting and session history",
    metaDescription:
      "Plan Magic nights, board games, movies, book clubs, sports and bar hangouts with multi-choice place voting, maps, notes and modular group tools.",
    navCases: "Use cases",
    navHowItWorks: "How it works",
    navCuration: "Visual curation",
    heroTitle: "Plan hangouts without losing the venue, the score or the thread.",
    heroBody:
      "Favo gives every friend group its own space: propose and vote on places, keep venue notes, log minutes, decks, movies or books, and keep your shared history across Web, iOS and Android.",
    heroPrimaryCta: "Explore use cases",
    heroSecondaryCta: "Open visual curation",
    pillarsHeading: "Built for real friend groups",
    casesHeading: "A tailored cell for every hangout",
    platformsHeading: "Responsive Web plus native iOS and Android",
    footerNote: "Real personal project by Igor Beduin built in the open.",
    themeToggleLabel: "Toggle light and dark theme",
    useCases: [
      {
        slug: "magic-the-gathering",
        preset: "magic",
        title: "Organize Magic: The Gathering nights",
        metaDescription:
          "Schedule Magic nights with venue voting, deck history, winners and match durations in Favo.",
        headline: "Magic nights with deck logs, match times and winners",
        summary:
          "Pick a local game store or a friend's house (with private address protection), record decks played and match durations, and track group stats over time.",
        highlights: [
          "Known venues plus private home addresses restricted to group members",
          "Deck tracking per player, winners list and match durations",
          "Optional card/commander autocomplete with full manual/offline fallback",
          "Group merging that creates a new group while preserving both originals read-only",
        ],
        beeCaption: "Hexagonal game table with cards and life counters",
      },
      {
        slug: "board-games",
        preset: "board_games",
        title: "Organize board game nights",
        metaDescription:
          "Plan board game nights, vote on the venue, log games played, scores, expansions and winners across sessions.",
        headline: "Board game nights with scores, winners and venue memory",
        summary:
          "Track every game that hits the table, high scores, playtime and which café or living room actually fits heavy strategy boxes.",
        highlights: [
          "Session-by-session log of games played, expansions and playtime",
          "Winners board and high-score tracking per game",
          "Persistent venue notes (table space, lighting, snacks)",
          "Per-meetup chat to coordinate who brings each box",
        ],
        beeCaption: "Hexagonal tabletop surrounded by tokens and dice",
      },
      {
        slug: "book-club",
        preset: "book_club",
        title: "Run a book club with friends",
        metaDescription:
          "Schedule book club meetups, vote on cafés or bookstores, save meeting minutes and log book ratings and quotes.",
        headline: "Book clubs with reading logs, quotes and meeting minutes",
        summary:
          "Vote on the monthly café, keep private or shared reading notes, and preserve ratings, favorite quotes and discussion prompts.",
        highlights: [
          "Structured book ratings, pages tracked and favorite quotes",
          "Individual session notes (shared with the group or private)",
          "Collaborative meeting minutes and pinned files",
          "Ranking of the club's favorite cafés and bookstores",
        ],
        beeCaption: "Cozy reading cell with stacked books and a warm mug",
      },
      {
        slug: "cinema",
        preset: "cinema",
        title: "Plan cinema outings and rate movies",
        metaDescription:
          "Vote on theaters with friends, pin showtimes in chat and build a shared movie rating diary across sessions.",
        headline: "Movie nights with theater voting and a shared film diary",
        summary:
          "Decide fast on the theater and post-movie hangout with multi-choice voting, then save group ratings and spoiler-tagged reviews.",
        highlights: [
          "Multi-choice voting for theaters and after-movie venues",
          "Multiple pinned messages for showtimes, seats and tickets",
          "0–10 group movie ratings with spoiler warnings",
          "Complete filmography watched together over time",
        ],
        beeCaption: "Cozy couch with cinema screen and popcorn",
      },
      {
        slug: "sports-and-esports",
        preset: "sports",
        title: "Organize in-person sports and e-sports",
        metaDescription:
          "Coordinate pickup games, courts and e-sports lobbies with RSVPs, map navigation links, team scores and MVPs.",
        headline: "In-person sports and e-sports with clear RSVPs and scores",
        summary:
          "Know who is actually showing up, jump straight into Google Maps, Apple Maps or Waze, and track team records, attendance and MVPs.",
        highlights: [
          "Clear RSVP states (going, maybe, not going)",
          "One-tap route deep links to courts and parks",
          "Team scoreboards, MVP leaderboard and attendance tracking",
          "Venue notes for parking, lighting and court quality",
        ],
        beeCaption: "Court and arena cell ready for match day",
      },
      {
        slug: "bars-picnics-and-events",
        preset: "bars",
        title: "Plan bars, picnics, birthdays and meetings",
        metaDescription:
          "Vote on the right bar, remember great drinks or places to avoid, and organize checklists for picnics and birthdays.",
        headline: "Bars, picnics, birthdays and meetings with venue memory",
        summary:
          "Never forget which bar had that favorite drink or which spot disappointed last time. Coordinate shared checklists and cost splits cleanly.",
        highlights: [
          "Persistent group and personal notes on every venue",
          "Overall and per-group ranking of most-visited places",
          "Shared item checklists and per-person cost splits",
          "Collaborative minutes and pinned files for meetings",
        ],
        beeCaption: "Shared hexagonal table with drinks and an open map",
      },
    ],
  },
};

export const USE_CASE_SLUG_PAIRS: ReadonlyArray<{ ptSlug: string; enSlug: string }> = [
  { ptSlug: "magic-the-gathering", enSlug: "magic-the-gathering" },
  { ptSlug: "jogos-de-tabuleiro", enSlug: "board-games" },
  { ptSlug: "clube-do-livro", enSlug: "book-club" },
  { ptSlug: "cinema", enSlug: "cinema" },
  { ptSlug: "esportes-e-esports", enSlug: "sports-and-esports" },
  { ptSlug: "bares-piqueniques-e-eventos", enSlug: "bars-picnics-and-events" },
];
