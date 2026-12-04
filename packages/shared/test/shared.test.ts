import { describe, expect, it } from "vitest";
import {
  GROUP_PRESETS,
  SITE_DICTIONARY,
  buildNavigationLinks,
  createGroupSchema,
  createPlaceSchema,
  mergeEnabledModules,
  redactPlaceForViewer,
  resolveInitialModules,
  tallyPlaceVotes,
} from "../src/index.js";

describe("maps & place privacy (ADR 002)", () => {
  it("builds navigation deep links for Google Maps, Apple Maps and Waze", () => {
    const links = buildNavigationLinks(
      { latitude: -15.793889, longitude: -47.882778 },
      "Bar Central",
    );
    expect(links.googleMaps).toContain("-15.793889,-47.882778");
    expect(links.appleMaps).toContain("ll=-15.793889,-47.882778");
    expect(links.appleMaps).toContain("q=Bar%20Central");
    expect(links.waze).toBe("https://waze.com/ul?ll=-15.793889,-47.882778&navigate=yes");
  });

  it("hides address, coordinates and navigation for private places when viewer is unauthorized", () => {
    const privateHome = {
      id: "11111111-1111-1111-1111-111111111111",
      name: "Casa do João",
      privacy: "private" as const,
      ownerGroupId: "22222222-2222-2222-2222-222222222222",
      provider: "manual" as const,
      providerPlaceId: null,
      formattedAddress: "SQN 308 Bloco A, Brasília",
      latitude: -15.76,
      longitude: -47.88,
      category: "home",
    };

    const hidden = redactPlaceForViewer(privateHome, false);
    expect(hidden.addressHidden).toBe(true);
    expect(hidden.formattedAddress).toBeNull();
    expect(hidden.latitude).toBeNull();
    expect(hidden.longitude).toBeNull();
    expect(hidden.navigation).toBeNull();

    const visible = redactPlaceForViewer(privateHome, true);
    expect(visible.addressHidden).toBe(false);
    expect(visible.formattedAddress).toBe("SQN 308 Bloco A, Brasília");
    expect(visible.navigation?.waze).toContain("-15.760000,-47.880000");
  });

  it("rejects private places without ownerGroupId", () => {
    const result = createPlaceSchema.safeParse({
      name: "Casa sem grupo",
      privacy: "private",
      latitude: -15.79,
      longitude: -47.88,
    });
    expect(result.success).toBe(false);
  });
});

describe("multi-choice voting tally", () => {
  it("counts unique votes per proposal and detects clear winner", () => {
    const summary = tallyPlaceVotes([
      {
        proposalId: "p1",
        placeId: "place-1",
        voterUserIds: ["u1", "u2", "u2"],
        createdAtIso: "2026-12-04T18:00:00Z",
      },
      {
        proposalId: "p2",
        placeId: "place-2",
        voterUserIds: ["u1", "u2", "u3"],
        createdAtIso: "2026-12-04T18:05:00Z",
      },
    ]);

    expect(summary.isTie).toBe(false);
    expect(summary.winnerProposalId).toBe("p2");
    expect(summary.tallies[0]?.votes).toBe(3);
    expect(summary.tallies[1]?.votes).toBe(2);
  });

  it("signals tie and respects organizer tiebreak only among tied leaders", () => {
    const proposals = [
      {
        proposalId: "p1",
        placeId: "pl1",
        voterUserIds: ["u1", "u2"],
        createdAtIso: "2026-12-04T18:00:00Z",
      },
      {
        proposalId: "p2",
        placeId: "pl2",
        voterUserIds: ["u2", "u3"],
        createdAtIso: "2026-12-04T18:01:00Z",
      },
      {
        proposalId: "p3",
        placeId: "pl3",
        voterUserIds: ["u4"],
        createdAtIso: "2026-12-04T18:02:00Z",
      },
    ];

    const unresolved = tallyPlaceVotes(proposals);
    expect(unresolved.isTie).toBe(true);
    expect(unresolved.winnerProposalId).toBeNull();

    const invalidTiebreak = tallyPlaceVotes(proposals, "p3");
    expect(invalidTiebreak.winnerProposalId).toBeNull();

    const resolved = tallyPlaceVotes(proposals, "p2");
    expect(resolved.isTie).toBe(true);
    expect(resolved.winnerProposalId).toBe("p2");
  });
});

describe("group presets, schemas and module merging", () => {
  it("prevents closed groups from enabling public SEO listing", () => {
    const result = createGroupSchema.safeParse({
      name: "Mesa Secreta",
      visibility: "closed",
      isPublicListing: true,
    });
    expect(result.success).toBe(false);
  });

  it("resolves preset modules and unions modules on group merge", () => {
    const magicModules = resolveInitialModules("magic");
    const bookModules = resolveInitialModules("book_club");
    expect(magicModules).toContain("magic_matches");
    expect(GROUP_PRESETS.book_club.defaultModules).toContain("book_club");

    const merged = mergeEnabledModules(magicModules, bookModules);
    expect(merged).toEqual(
      expect.arrayContaining([
        "magic_matches",
        "winners_board",
        "book_club",
        "session_minutes",
        "session_notes",
      ]),
    );
    expect(new Set(merged).size).toBe(merged.length);
  });

  it("ships complete pt-BR and en i18n dictionaries", () => {
    expect(SITE_DICTIONARY["pt-BR"].useCases.length).toBeGreaterThanOrEqual(6);
    expect(SITE_DICTIONARY.en.brandName).toBe("Favo");
  });
});
