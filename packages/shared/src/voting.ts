export interface ProposalVoteInput {
  proposalId: string;
  placeId: string;
  voterUserIds: readonly string[];
  createdAtIso: string;
}

export interface ProposalTally {
  proposalId: string;
  placeId: string;
  votes: number;
  isLeader: boolean;
}

export interface VotingSummary {
  tallies: ProposalTally[];
  leaderIds: string[];
  isTie: boolean;
  winnerProposalId: string | null;
}

/**
 * Apuração determinística da votação multi-escolha (Rodada 2).
 * Em caso de empate no topo, sinaliza `isTie: true` para desempate pelo organizador.
 */
export function tallyPlaceVotes(
  proposals: readonly ProposalVoteInput[],
  organizerTiebreakProposalId?: string | null,
): VotingSummary {
  if (proposals.length === 0) {
    return { tallies: [], leaderIds: [], isTie: false, winnerProposalId: null };
  }

  const counted = proposals.map((proposal) => ({
    proposalId: proposal.proposalId,
    placeId: proposal.placeId,
    votes: new Set(proposal.voterUserIds).size,
    createdAtIso: proposal.createdAtIso,
  }));

  counted.sort((a, b) => {
    if (b.votes !== a.votes) return b.votes - a.votes;
    return a.createdAtIso.localeCompare(b.createdAtIso);
  });

  const maxVotes = counted[0]?.votes ?? 0;
  const leaders = maxVotes > 0 ? counted.filter((item) => item.votes === maxVotes) : [];
  const leaderIds = leaders.map((item) => item.proposalId);
  const isTie = leaderIds.length > 1;

  let winnerProposalId: string | null = null;
  if (leaderIds.length === 1) {
    winnerProposalId = leaderIds[0] ?? null;
  } else if (
    isTie &&
    organizerTiebreakProposalId &&
    leaderIds.includes(organizerTiebreakProposalId)
  ) {
    winnerProposalId = organizerTiebreakProposalId;
  }

  return {
    tallies: counted.map((item) => ({
      proposalId: item.proposalId,
      placeId: item.placeId,
      votes: item.votes,
      isLeader: maxVotes > 0 && item.votes === maxVotes,
    })),
    leaderIds,
    isTie,
    winnerProposalId,
  };
}
