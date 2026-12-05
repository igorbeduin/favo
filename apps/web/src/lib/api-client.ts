import type {
  CatalogSource,
  ConsolidatedGroupStats,
  GroupPreset,
  Locale,
  ModuleDefinition,
  ModuleKey,
  PresetDefinition,
  ThemePreference,
} from "@favo/shared";

export interface UserProfile {
  id: string;
  email: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  locale: Locale;
  themePreference: ThemePreference;
}

export interface FriendEntry {
  friendshipId: string;
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  updatedAt: string;
}

export interface FriendList {
  accepted: FriendEntry[];
  incomingPending: FriendEntry[];
  outgoingPending: FriendEntry[];
}

export interface GroupSummary {
  id: string;
  slug: string;
  name: string;
  description: string;
  visibility: "closed" | "open";
  openJoinMode: "instant" | "approval";
  isPublicListing: boolean;
  status: "active" | "archived_readonly";
  coverUrl: string | null;
  preset: GroupPreset;
  enabledModules: string[];
  myRole?: string;
}

export interface PlaceView {
  id: string;
  name: string;
  privacy: "public" | "private";
  addressHidden: boolean;
  formattedAddress: string | null;
  latitude: number | null;
  longitude: number | null;
  category: string;
  navigation: { googleMaps: string; appleMaps: string; waze: string } | null;
}

export interface MapSearchResult {
  provider: "google_places" | "manual";
  providerPlaceId: string;
  name: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
  category: string;
  navigation: { googleMaps: string; appleMaps: string; waze: string };
}

export interface MeetupItem {
  id: string;
  groupId: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string | null;
  status: string;
  rsvpCounts: { going: number; maybe: number; notGoing: number };
  myRsvp: string | null;
  place: PlaceView | null;
}

export interface ProposalItem {
  id: string;
  note: string;
  votes: number;
  votedByMe: boolean;
  place: PlaceView;
}

export interface ProposalsResponse {
  proposals: ProposalItem[];
  summary: {
    leaderIds: string[];
    isTie: boolean;
    winnerProposalId: string | null;
  };
}

export interface ChatMessage {
  id: string;
  groupId: string;
  meetupId: string | null;
  author: { id: string; handle: string; displayName: string };
  body: string;
  isPinned: boolean;
  createdAt: string;
}

export interface FrequentPlaceItem {
  visitCount: number;
  lastVisitedAt: string;
  place: PlaceView;
}

export interface PlaceNotesResponse {
  personalNotes: Array<{ id: string; sentiment: string | null; body: string; createdAt: string }>;
  groupNotes: Array<{
    id: string;
    authorName: string;
    sentiment: string | null;
    body: string;
    createdAt: string;
  }>;
}

export interface SessionDetail {
  meetupId: string;
  minutes: { bodyMarkdown: string; updatedAt: string } | null;
  groupNotes: Array<{ id: string; authorName: string; body: string; updatedAt: string }>;
  myPrivateNote: { id: string; body: string; updatedAt: string } | null;
}

export interface GroupHistoryResponse {
  groupId: string;
  sessions: Array<{
    meetupId: string;
    originGroupId?: string;
    originGroupName?: string;
    title: string;
    startsAt: string;
    status: string;
    placeName: string | null;
    minutesMarkdown: string | null;
    groupNotesCount: number;
    hasMyPrivateNote: boolean;
  }>;
}

export interface ModuleEntryItem {
  id: string;
  meetupId: string;
  moduleKey: ModuleKey;
  payload: Record<string, unknown>;
  createdByUserId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CatalogSearchResponse {
  source: CatalogSource;
  query: string;
  mode: "live" | "stub" | "fallback_manual";
  items: Array<{
    source: CatalogSource;
    externalId: string;
    title: string;
    subtitle: string | null;
    year: number | null;
    metadata?: Record<string, unknown>;
  }>;
}

export interface MergeProposalItem {
  id: string;
  sourceGroupAId: string;
  sourceGroupAName: string;
  sourceGroupBId: string;
  sourceGroupBName: string;
  proposedByUserId: string;
  proposedByName: string;
  newName: string;
  newDescription: string;
  newVisibility: "closed" | "open";
  newPreset: string;
  newEnabledModules: string[];
  coverSource: string;
  status: string;
  resultingGroupId: string | null;
  createdAt: string;
  resolvedAt: string | null;
  canApprove: boolean;
}

export interface GroupLineageResponse {
  groupId: string;
  ancestorGroupIds: string[];
  mergedFrom: {
    mergeId: string;
    mergedAt: string;
    sourceGroupA: { id: string; slug: string; name: string };
    sourceGroupB: { id: string; slug: string; name: string };
    approvedByAName: string;
    approvedByBName: string;
  } | null;
  mergedInto: {
    id: string;
    slug: string;
    name: string;
    mergedAt: string;
  } | null;
}

export class FavoApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
  ) {
    super(code);
  }
}

export class FavoWebClient {
  constructor(
    private readonly baseUrl: string,
    private token: string | null = null,
  ) {}

  setToken(token: string | null): void {
    this.token = token;
  }

  getToken(): string | null {
    return this.token;
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    if (this.token) {
      headers.set("Authorization", `Bearer ${this.token}`);
    }
    if (init.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const res = await fetch(`${this.baseUrl.replace(/\/$/, "")}${path}`, {
      ...init,
      headers,
    });

    if (res.status === 204) {
      return undefined as T;
    }

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      throw new FavoApiError(res.status, String(data.error ?? "request_failed"));
    }
    return data as T;
  }

  register(payload: {
    email: string;
    handle: string;
    displayName: string;
    password: string;
  }): Promise<{ token: string; user: UserProfile }> {
    return this.request("/v1/auth/register", { method: "POST", body: JSON.stringify(payload) });
  }

  login(payload: { email: string; password: string }): Promise<{
    token: string;
    user: UserProfile;
  }> {
    return this.request("/v1/auth/login", { method: "POST", body: JSON.stringify(payload) });
  }

  logout(): Promise<void> {
    return this.request("/v1/auth/logout", { method: "POST" });
  }

  getMe(): Promise<UserProfile> {
    return this.request("/v1/me");
  }

  listFriends(): Promise<FriendList> {
    return this.request("/v1/friends");
  }

  requestFriend(targetHandle: string): Promise<{ friendshipId: string; status: string }> {
    return this.request("/v1/friends/requests", {
      method: "POST",
      body: JSON.stringify({ targetHandle }),
    });
  }

  respondFriend(friendshipId: string, action: "accept" | "decline" | "block"): Promise<unknown> {
    return this.request(`/v1/friends/requests/${friendshipId}/respond`, {
      method: "POST",
      body: JSON.stringify({ action }),
    });
  }

  createFriendInvite(): Promise<{ code: string; inviteUrl: string; expiresAt: string }> {
    return this.request("/v1/friends/invites", { method: "POST", body: JSON.stringify({}) });
  }

  redeemFriendInvite(code: string): Promise<{ friendshipId: string; status: string }> {
    return this.request(`/v1/friends/invites/${encodeURIComponent(code)}/redeem`, {
      method: "POST",
    });
  }

  listGroups(): Promise<{ groups: GroupSummary[] }> {
    return this.request("/v1/groups");
  }

  createGroup(payload: {
    name: string;
    description: string;
    visibility: "closed" | "open";
    openJoinMode: "instant" | "approval";
    isPublicListing: boolean;
    preset: GroupPreset;
  }): Promise<GroupSummary> {
    return this.request("/v1/groups", { method: "POST", body: JSON.stringify(payload) });
  }

  listMessages(
    groupId: string,
    meetupId?: string | null,
  ): Promise<{ messages: ChatMessage[]; pinnedMessages: ChatMessage[] }> {
    const q = meetupId ? `?meetupId=${encodeURIComponent(meetupId)}` : "";
    return this.request(`/v1/groups/${groupId}/messages${q}`);
  }

  postMessage(groupId: string, body: string, meetupId?: string | null): Promise<{ id: string }> {
    return this.request(`/v1/groups/${groupId}/messages`, {
      method: "POST",
      body: JSON.stringify({ body, meetupId: meetupId ?? null }),
    });
  }

  pinMessage(groupId: string, messageId: string): Promise<unknown> {
    return this.request(`/v1/groups/${groupId}/messages/${messageId}/pin`, { method: "POST" });
  }

  unpinMessage(groupId: string, messageId: string): Promise<void> {
    return this.request(`/v1/groups/${groupId}/messages/${messageId}/pin`, { method: "DELETE" });
  }

  searchMap(query: string): Promise<{ results: MapSearchResult[] }> {
    return this.request(`/v1/maps/search?q=${encodeURIComponent(query)}`);
  }

  listKnownPlaces(groupId?: string): Promise<{ places: PlaceView[] }> {
    const q = groupId ? `?groupId=${encodeURIComponent(groupId)}` : "";
    return this.request(`/v1/places${q}`);
  }

  createPlace(payload: {
    name: string;
    privacy: "public" | "private";
    ownerGroupId?: string | null;
    provider?: "manual" | "google_places";
    providerPlaceId?: string | null;
    formattedAddress: string;
    latitude: number;
    longitude: number;
    category?: string;
  }): Promise<PlaceView> {
    return this.request("/v1/places", { method: "POST", body: JSON.stringify(payload) });
  }

  listMeetups(groupId: string): Promise<{ meetups: MeetupItem[] }> {
    return this.request(`/v1/groups/${groupId}/meetups`);
  }

  createMeetup(
    groupId: string,
    payload: { title: string; startsAt: string; selectedPlaceId?: string | null },
  ): Promise<{ id: string; status: string }> {
    return this.request(`/v1/groups/${groupId}/meetups`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  setRsvp(meetupId: string, status: "going" | "maybe" | "not_going"): Promise<unknown> {
    return this.request(`/v1/meetups/${meetupId}/rsvp`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
  }

  listProposals(meetupId: string): Promise<ProposalsResponse> {
    return this.request(`/v1/meetups/${meetupId}/proposals`);
  }

  proposePlace(meetupId: string, placeId: string, note = ""): Promise<{ id: string }> {
    return this.request(`/v1/meetups/${meetupId}/proposals`, {
      method: "POST",
      body: JSON.stringify({ placeId, note }),
    });
  }

  voteProposal(meetupId: string, proposalId: string): Promise<unknown> {
    return this.request(`/v1/meetups/${meetupId}/proposals/${proposalId}/vote`, {
      method: "POST",
    });
  }

  unvoteProposal(meetupId: string, proposalId: string): Promise<void> {
    return this.request(`/v1/meetups/${meetupId}/proposals/${proposalId}/vote`, {
      method: "DELETE",
    });
  }

  closeVoting(meetupId: string, tiebreakProposalId?: string | null): Promise<unknown> {
    return this.request(`/v1/meetups/${meetupId}/voting/close`, {
      method: "POST",
      body: JSON.stringify({ tiebreakProposalId: tiebreakProposalId ?? null }),
    });
  }

  getFrequentPlaces(groupId?: string): Promise<{ places: FrequentPlaceItem[] }> {
    const path = groupId ? `/v1/groups/${groupId}/places/frequent` : "/v1/places/frequent";
    return this.request(path);
  }

  listPlaceNotes(placeId: string, groupId?: string): Promise<PlaceNotesResponse> {
    const q = groupId ? `?groupId=${encodeURIComponent(groupId)}` : "";
    return this.request(`/v1/places/${placeId}/notes${q}`);
  }

  createPlaceNote(
    placeId: string,
    payload: {
      scope: "group" | "personal";
      groupId?: string | null;
      sentiment?: "positive" | "neutral" | "warning" | "avoid" | null;
      body: string;
    },
  ): Promise<unknown> {
    return this.request(`/v1/places/${placeId}/notes`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  getSession(meetupId: string): Promise<SessionDetail> {
    return this.request(`/v1/meetups/${meetupId}/session`);
  }

  saveMinutes(meetupId: string, bodyMarkdown: string): Promise<unknown> {
    return this.request(`/v1/meetups/${meetupId}/minutes`, {
      method: "PUT",
      body: JSON.stringify({ bodyMarkdown }),
    });
  }

  saveSessionNote(
    meetupId: string,
    visibility: "group" | "private",
    body: string,
  ): Promise<unknown> {
    return this.request(`/v1/meetups/${meetupId}/notes`, {
      method: "PUT",
      body: JSON.stringify({ visibility, body }),
    });
  }

  getGroupHistory(groupId: string): Promise<GroupHistoryResponse> {
    return this.request(`/v1/groups/${groupId}/history`);
  }

  getModulesCatalog(): Promise<{ modules: ModuleDefinition[]; presets: PresetDefinition[] }> {
    return this.request("/v1/modules/catalog");
  }

  updateGroupModules(
    groupId: string,
    payload: { preset?: GroupPreset; enabledModules: ModuleKey[] },
  ): Promise<{ groupId: string; preset: string; enabledModules: ModuleKey[] }> {
    return this.request(`/v1/groups/${groupId}/modules`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  }

  listModuleEntries(
    meetupId: string,
  ): Promise<{ meetupId: string; effectiveModules: ModuleKey[]; entries: ModuleEntryItem[] }> {
    return this.request(`/v1/meetups/${meetupId}/module-entries`);
  }

  createModuleEntry(
    meetupId: string,
    moduleKey: ModuleKey,
    payload: Record<string, unknown>,
  ): Promise<ModuleEntryItem> {
    return this.request(`/v1/meetups/${meetupId}/module-entries`, {
      method: "POST",
      body: JSON.stringify({ moduleKey, payload }),
    });
  }

  deleteModuleEntry(meetupId: string, entryId: string): Promise<{ deleted: boolean }> {
    return this.request(`/v1/meetups/${meetupId}/module-entries/${entryId}`, {
      method: "DELETE",
    });
  }

  getGroupStats(groupId: string): Promise<{ groupId: string; stats: ConsolidatedGroupStats }> {
    return this.request(`/v1/groups/${groupId}/stats`);
  }

  searchCatalog(source: CatalogSource, query: string): Promise<CatalogSearchResponse> {
    return this.request(
      `/v1/catalog/search?source=${encodeURIComponent(source)}&q=${encodeURIComponent(query)}`,
    );
  }

  listMergeProposals(): Promise<{ proposals: MergeProposalItem[] }> {
    return this.request("/v1/groups/merge-proposals");
  }

  createMergeProposal(payload: {
    sourceGroupAId: string;
    sourceGroupBId: string;
    newName: string;
    newDescription?: string;
    newVisibility: "closed" | "open";
    newPreset: GroupPreset;
    executeImmediately?: boolean;
  }): Promise<{ status: string; proposalId?: string; newGroup?: GroupSummary }> {
    return this.request("/v1/groups/merge-proposals", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  respondMergeProposal(
    proposalId: string,
    action: "approve" | "reject" | "cancel",
  ): Promise<{ status: string; newGroup?: GroupSummary }> {
    return this.request(`/v1/groups/merge-proposals/${proposalId}/respond`, {
      method: "POST",
      body: JSON.stringify({ action }),
    });
  }

  getGroupLineage(groupId: string): Promise<GroupLineageResponse> {
    return this.request(`/v1/groups/${groupId}/lineage`);
  }

  connectGroupSocket(
    groupId: string,
    meetupId: string | null,
    onEvent: () => void,
  ): WebSocket | null {
    if (!this.token) return null;
    try {
      const wsBase = this.baseUrl.replace(/^http/, "ws").replace(/\/$/, "");
      const params = new URLSearchParams({ token: this.token });
      if (meetupId) params.set("meetupId", meetupId);
      const ws = new WebSocket(`${wsBase}/ws/groups/${groupId}?${params.toString()}`);
      ws.addEventListener("message", onEvent);
      return ws;
    } catch {
      return null;
    }
  }
}
