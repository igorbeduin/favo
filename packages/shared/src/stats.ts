import {
  type BoardGamePayload,
  type BookClubPayload,
  type EventChecklistPayload,
  type MagicMatchPayload,
  type MovieRatingPayload,
  type SportsScorePayload,
  type WinnersBoardPayload,
  validateModulePayload,
} from "./module-schemas.js";

export interface RawModuleEntry {
  id: string;
  meetupId: string;
  moduleKey: string;
  payload: unknown;
  createdAt: string;
}

export interface WinnerStanding {
  name: string;
  wins: number;
  sources: string[];
}

export interface ChecklistSplitSummary {
  totalCents: number;
  participantsCount: number;
  perPersonCents: number;
}

export function computeChecklistSplit(payload: EventChecklistPayload): ChecklistSplitSummary {
  const totalCents = payload.items.reduce((acc, item) => acc + (item.estimatedCostCents ?? 0), 0);
  const participantsCount = Math.max(1, payload.participantsCount ?? 1);
  return {
    totalCents,
    participantsCount,
    perPersonCents: Math.round(totalCents / participantsCount),
  };
}

export interface ConsolidatedGroupStats {
  totalSessions: number;
  totalEntries: number;
  entriesByModule: Record<string, number>;
  winnersBoard: WinnerStanding[];
  magic: {
    totalMatches: number;
    avgDurationMinutes: number | null;
    formats: Record<string, number>;
    topDecks: Array<{ deckName: string; plays: number; wins: number; winRate: number }>;
    playerStandings: Array<{ playerName: string; plays: number; wins: number; winRate: number }>;
    matchups: Array<{
      meetupId: string;
      format: string;
      winnerName: string;
      durationMinutes: number | null;
      decks: Array<{ playerName: string; deckName: string; commander: string | null }>;
      createdAt: string;
    }>;
  };
  boardGames: {
    totalPlays: number;
    totalMinutes: number;
    games: Array<{
      gameTitle: string;
      plays: number;
      avgScore: number | null;
      highScore: number | null;
      totalMinutes: number;
      topWinner: string | null;
    }>;
    playerWins: Array<{ playerName: string; plays: number; wins: number }>;
  };
  movies: {
    totalReviews: number;
    uniqueMovies: number;
    ranking: Array<{
      movieTitle: string;
      releaseYear: number | null;
      avgRating: number;
      reviewsCount: number;
      rewatchYesCount: number;
    }>;
  };
  books: {
    totalReviews: number;
    uniqueBooks: number;
    totalPagesRead: number;
    readingList: Array<{
      bookTitle: string;
      author: string;
      avgRating: number;
      reviewsCount: number;
      pages: number | null;
      quotesCount: number;
    }>;
  };
  sports: {
    totalMatches: number;
    byKind: { in_person: number; esports: number };
    disciplines: Record<string, number>;
    teamRecords: Array<{
      teamName: string;
      wins: number;
      draws: number;
      losses: number;
      pointsFor: number;
      pointsAgainst: number;
    }>;
    mvpLeaderboard: Array<{ name: string; count: number }>;
    attendance: Array<{ playerName: string; matches: number }>;
  };
  eventChecklist: {
    totalLists: number;
    totalItems: number;
    completedItems: number;
    completionRate: number;
    totalEstimatedCostCents: number;
  };
}

function addWin(
  map: Map<string, { wins: number; sources: Set<string> }>,
  name: string,
  source: string,
) {
  const key = name.trim();
  if (!key) return;
  const entry = map.get(key) ?? { wins: 0, sources: new Set<string>() };
  entry.wins += 1;
  entry.sources.add(source);
  map.set(key, entry);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function consolidateGroupStats(
  entries: readonly RawModuleEntry[],
  totalSessions: number,
): ConsolidatedGroupStats {
  const entriesByModule: Record<string, number> = {};
  const winnersMap = new Map<string, { wins: number; sources: Set<string> }>();

  // Magic accumulators
  let magicMatches = 0;
  let magicDurationSum = 0;
  let magicDurationCount = 0;
  const magicFormats: Record<string, number> = {};
  const magicDecks = new Map<string, { plays: number; wins: number }>();
  const magicPlayers = new Map<string, { plays: number; wins: number }>();
  const magicMatchups: ConsolidatedGroupStats["magic"]["matchups"] = [];

  // Board game accumulators
  let boardPlays = 0;
  let boardMinutes = 0;
  const boardGamesMap = new Map<
    string,
    {
      plays: number;
      scoreSum: number;
      scoreCount: number;
      highScore: number | null;
      totalMinutes: number;
      winnerCounts: Map<string, number>;
    }
  >();
  const boardPlayers = new Map<string, { plays: number; wins: number }>();

  // Movies accumulators
  let movieReviews = 0;
  const moviesMap = new Map<
    string,
    {
      movieTitle: string;
      releaseYear: number | null;
      ratingSum: number;
      count: number;
      rewatchYes: number;
    }
  >();

  // Books accumulators
  let bookReviews = 0;
  const booksMap = new Map<
    string,
    {
      bookTitle: string;
      author: string;
      ratingSum: number;
      count: number;
      pages: number | null;
      quotesCount: number;
    }
  >();

  // Sports accumulators
  let sportsMatches = 0;
  const sportsByKind = { in_person: 0, esports: 0 };
  const sportsDisciplines: Record<string, number> = {};
  const sportsTeamRecords = new Map<
    string,
    { wins: number; draws: number; losses: number; pointsFor: number; pointsAgainst: number }
  >();
  const mvpMap = new Map<string, number>();
  const sportsAttendance = new Map<string, number>();

  // Event checklist accumulators
  let checklistCount = 0;
  let checklistItems = 0;
  let checklistDone = 0;
  let checklistCostCents = 0;

  for (const raw of entries) {
    entriesByModule[raw.moduleKey] = (entriesByModule[raw.moduleKey] ?? 0) + 1;
    const parsed = validateModulePayload(raw.moduleKey, raw.payload);
    if (!parsed.success) {
      continue;
    }

    switch (parsed.data.moduleKey) {
      case "winners_board": {
        const p: WinnersBoardPayload = parsed.data.payload;
        addWin(winnersMap, p.winnerName, p.activity);
        break;
      }
      case "magic_matches": {
        const p: MagicMatchPayload = parsed.data.payload;
        magicMatches += 1;
        magicFormats[p.format] = (magicFormats[p.format] ?? 0) + 1;
        if (typeof p.durationMinutes === "number") {
          magicDurationSum += p.durationMinutes;
          magicDurationCount += 1;
        }
        addWin(winnersMap, p.winnerName, "Magic");
        magicMatchups.push({
          meetupId: raw.meetupId,
          format: p.format,
          winnerName: p.winnerName,
          durationMinutes: p.durationMinutes ?? null,
          decks: p.participants.map((pt) => ({
            playerName: pt.playerName,
            deckName: pt.deckName,
            commander: pt.commander ?? null,
          })),
          createdAt: raw.createdAt,
        });
        const winnerKey = p.winnerName.trim().toLowerCase();
        for (const participant of p.participants) {
          const isWinner = participant.playerName.trim().toLowerCase() === winnerKey;
          const deck = magicDecks.get(participant.deckName) ?? { plays: 0, wins: 0 };
          deck.plays += 1;
          if (isWinner) deck.wins += 1;
          magicDecks.set(participant.deckName, deck);

          const player = magicPlayers.get(participant.playerName) ?? { plays: 0, wins: 0 };
          player.plays += 1;
          if (isWinner) player.wins += 1;
          magicPlayers.set(participant.playerName, player);
        }
        break;
      }
      case "board_games": {
        const p: BoardGamePayload = parsed.data.payload;
        boardPlays += 1;
        if (typeof p.durationMinutes === "number") {
          boardMinutes += p.durationMinutes;
        }
        const game = boardGamesMap.get(p.gameTitle) ?? {
          plays: 0,
          scoreSum: 0,
          scoreCount: 0,
          highScore: null,
          totalMinutes: 0,
          winnerCounts: new Map<string, number>(),
        };
        game.plays += 1;
        if (typeof p.durationMinutes === "number") {
          game.totalMinutes += p.durationMinutes;
        }
        for (const player of p.players) {
          if (typeof player.score === "number") {
            game.scoreSum += player.score;
            game.scoreCount += 1;
            game.highScore =
              game.highScore === null ? player.score : Math.max(game.highScore, player.score);
          }
          const stats = boardPlayers.get(player.playerName) ?? { plays: 0, wins: 0 };
          stats.plays += 1;
          if (player.isWinner) {
            stats.wins += 1;
            game.winnerCounts.set(
              player.playerName,
              (game.winnerCounts.get(player.playerName) ?? 0) + 1,
            );
            addWin(winnersMap, player.playerName, p.gameTitle);
          }
          boardPlayers.set(player.playerName, stats);
        }
        boardGamesMap.set(p.gameTitle, game);
        break;
      }
      case "movie_ratings": {
        const p: MovieRatingPayload = parsed.data.payload;
        movieReviews += 1;
        const key = `${p.movieTitle.trim().toLowerCase()}::${p.releaseYear ?? ""}`;
        const existing = moviesMap.get(key) ?? {
          movieTitle: p.movieTitle,
          releaseYear: p.releaseYear ?? null,
          ratingSum: 0,
          count: 0,
          rewatchYes: 0,
        };
        existing.ratingSum += p.rating;
        existing.count += 1;
        if (p.wouldRewatch) existing.rewatchYes += 1;
        moviesMap.set(key, existing);
        break;
      }
      case "book_club": {
        const p: BookClubPayload = parsed.data.payload;
        bookReviews += 1;
        const key = `${p.bookTitle.trim().toLowerCase()}::${p.author.trim().toLowerCase()}`;
        const existing = booksMap.get(key) ?? {
          bookTitle: p.bookTitle,
          author: p.author,
          ratingSum: 0,
          count: 0,
          pages: p.pages ?? null,
          quotesCount: 0,
        };
        existing.ratingSum += p.rating;
        existing.count += 1;
        if (p.pages && !existing.pages) existing.pages = p.pages;
        if (p.favoriteQuote?.trim()) existing.quotesCount += 1;
        booksMap.set(key, existing);
        break;
      }
      case "sports_scores": {
        const p: SportsScorePayload = parsed.data.payload;
        sportsMatches += 1;
        sportsByKind[p.kind] += 1;
        sportsDisciplines[p.discipline] = (sportsDisciplines[p.discipline] ?? 0) + 1;

        const recA = sportsTeamRecords.get(p.teamAName) ?? {
          wins: 0,
          draws: 0,
          losses: 0,
          pointsFor: 0,
          pointsAgainst: 0,
        };
        const recB = sportsTeamRecords.get(p.teamBName) ?? {
          wins: 0,
          draws: 0,
          losses: 0,
          pointsFor: 0,
          pointsAgainst: 0,
        };
        recA.pointsFor += p.teamAScore;
        recA.pointsAgainst += p.teamBScore;
        recB.pointsFor += p.teamBScore;
        recB.pointsAgainst += p.teamAScore;

        if (p.teamAScore > p.teamBScore) {
          recA.wins += 1;
          recB.losses += 1;
          addWin(winnersMap, p.teamAName, p.discipline);
        } else if (p.teamBScore > p.teamAScore) {
          recB.wins += 1;
          recA.losses += 1;
          addWin(winnersMap, p.teamBName, p.discipline);
        } else {
          recA.draws += 1;
          recB.draws += 1;
        }
        sportsTeamRecords.set(p.teamAName, recA);
        sportsTeamRecords.set(p.teamBName, recB);
        if (p.mvpName?.trim()) {
          const mvp = p.mvpName.trim();
          mvpMap.set(mvp, (mvpMap.get(mvp) ?? 0) + 1);
        }
        const attendees = new Set<string>([...(p.teamAPlayers ?? []), ...(p.teamBPlayers ?? [])]);
        for (const player of attendees) {
          sportsAttendance.set(player, (sportsAttendance.get(player) ?? 0) + 1);
        }
        break;
      }
      case "event_checklist": {
        const p: EventChecklistPayload = parsed.data.payload;
        checklistCount += 1;
        for (const item of p.items) {
          checklistItems += 1;
          if (item.done) checklistDone += 1;
          if (typeof item.estimatedCostCents === "number") {
            checklistCostCents += item.estimatedCostCents;
          }
        }
        break;
      }
    }
  }

  const winnersBoard: WinnerStanding[] = Array.from(winnersMap.entries())
    .map(([name, data]) => ({
      name,
      wins: data.wins,
      sources: Array.from(data.sources).sort(),
    }))
    .sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name));

  const topDecks = Array.from(magicDecks.entries())
    .map(([deckName, d]) => ({
      deckName,
      plays: d.plays,
      wins: d.wins,
      winRate: d.plays > 0 ? round1((d.wins / d.plays) * 100) : 0,
    }))
    .sort((a, b) => b.wins - a.wins || b.plays - a.plays || a.deckName.localeCompare(b.deckName));

  const playerStandings = Array.from(magicPlayers.entries())
    .map(([playerName, d]) => ({
      playerName,
      plays: d.plays,
      wins: d.wins,
      winRate: d.plays > 0 ? round1((d.wins / d.plays) * 100) : 0,
    }))
    .sort(
      (a, b) => b.wins - a.wins || b.plays - a.plays || a.playerName.localeCompare(b.playerName),
    );

  const games = Array.from(boardGamesMap.entries())
    .map(([gameTitle, g]) => {
      let topWinner: string | null = null;
      let maxWins = 0;
      for (const [player, wins] of g.winnerCounts.entries()) {
        if (wins > maxWins) {
          maxWins = wins;
          topWinner = player;
        }
      }
      return {
        gameTitle,
        plays: g.plays,
        avgScore: g.scoreCount > 0 ? round1(g.scoreSum / g.scoreCount) : null,
        highScore: g.highScore,
        totalMinutes: g.totalMinutes,
        topWinner,
      };
    })
    .sort((a, b) => b.plays - a.plays || a.gameTitle.localeCompare(b.gameTitle));

  const boardPlayerWins = Array.from(boardPlayers.entries())
    .map(([playerName, p]) => ({ playerName, plays: p.plays, wins: p.wins }))
    .sort(
      (a, b) => b.wins - a.wins || b.plays - a.plays || a.playerName.localeCompare(b.playerName),
    );

  const movieRanking = Array.from(moviesMap.values())
    .map((m) => ({
      movieTitle: m.movieTitle,
      releaseYear: m.releaseYear,
      avgRating: round1(m.ratingSum / m.count),
      reviewsCount: m.count,
      rewatchYesCount: m.rewatchYes,
    }))
    .sort((a, b) => b.avgRating - a.avgRating || b.reviewsCount - a.reviewsCount);

  const readingList = Array.from(booksMap.values())
    .map((b) => ({
      bookTitle: b.bookTitle,
      author: b.author,
      avgRating: round1(b.ratingSum / b.count),
      reviewsCount: b.count,
      pages: b.pages,
      quotesCount: b.quotesCount,
    }))
    .sort((a, b) => b.avgRating - a.avgRating || a.bookTitle.localeCompare(b.bookTitle));

  const totalPagesRead = readingList.reduce((acc, b) => acc + (b.pages ?? 0), 0);

  const teamRecords = Array.from(sportsTeamRecords.entries())
    .map(([teamName, r]) => ({ teamName, ...r }))
    .sort(
      (a, b) =>
        b.wins - a.wins || b.pointsFor - a.pointsFor || a.teamName.localeCompare(b.teamName),
    );

  const mvpLeaderboard = Array.from(mvpMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const attendance = Array.from(sportsAttendance.entries())
    .map(([playerName, matches]) => ({ playerName, matches }))
    .sort((a, b) => b.matches - a.matches || a.playerName.localeCompare(b.playerName));

  return {
    totalSessions,
    totalEntries: entries.length,
    entriesByModule,
    winnersBoard,
    magic: {
      totalMatches: magicMatches,
      avgDurationMinutes:
        magicDurationCount > 0 ? round1(magicDurationSum / magicDurationCount) : null,
      formats: magicFormats,
      topDecks,
      playerStandings,
      matchups: [...magicMatchups].reverse().slice(0, 50),
    },
    boardGames: {
      totalPlays: boardPlays,
      totalMinutes: boardMinutes,
      games,
      playerWins: boardPlayerWins,
    },
    movies: {
      totalReviews: movieReviews,
      uniqueMovies: movieRanking.length,
      ranking: movieRanking,
    },
    books: {
      totalReviews: bookReviews,
      uniqueBooks: readingList.length,
      totalPagesRead,
      readingList,
    },
    sports: {
      totalMatches: sportsMatches,
      byKind: sportsByKind,
      disciplines: sportsDisciplines,
      teamRecords,
      mvpLeaderboard,
      attendance,
    },
    eventChecklist: {
      totalLists: checklistCount,
      totalItems: checklistItems,
      completedItems: checklistDone,
      completionRate: checklistItems > 0 ? round1((checklistDone / checklistItems) * 100) : 0,
      totalEstimatedCostCents: checklistCostCents,
    },
  };
}
