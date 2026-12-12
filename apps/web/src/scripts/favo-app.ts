import type { GroupPreset, ModuleKey } from "@favo/shared";
import { ENTRY_MODULE_KEYS, MODULE_CATALOG } from "@favo/shared/modules";
import {
  FavoApiError,
  FavoWebClient,
  type GroupSummary,
  type MapSearchResult,
  type MeetupItem,
  type PlaceView,
  type UserProfile,
} from "../lib/api-client.js";
import { createBeeNicheSvg } from "../lib/bee-svg.js";
import {
  extractModulePayloadFromForm,
  formatModuleEntrySummary,
  getCatalogSourceForModule,
  renderConsolidatedStats,
  renderDynamicModuleFields,
  renderGroupModulesCheckboxes,
} from "../lib/v1-panels.js";

const TOKEN_KEY = "favo_session_token";

/** Nome legível de cada preset, igual às opções do formulário de criar favo. */
const PRESET_LABELS: Record<GroupPreset, string> = {
  custom: "Personalizado",
  magic: "Magic: The Gathering",
  board_games: "Jogos de tabuleiro",
  sports: "Esportes presenciais",
  esports: "E-sports",
  cinema: "Cinema",
  book_club: "Clube do livro",
  birthday_event: "Aniversários e eventos",
  bars: "Bares",
  picnic: "Piqueniques",
  meetings: "Reuniões",
};

function presetLabel(preset: string): string {
  return PRESET_LABELS[preset as GroupPreset] ?? preset;
}
const DEFAULT_API_BASE = "http://127.0.0.1:3333";

function byId<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Elemento ausente: #${id}`);
  return node as T;
}

function clear(node: HTMLElement): void {
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

function makeEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function renderNavigationLinks(place: PlaceView): HTMLElement | null {
  if (!place.navigation) return null;
  const wrap = makeEl("div", "inline-actions");
  const links: Array<[string, string]> = [
    ["Google Maps", place.navigation.googleMaps],
    ["Apple Maps", place.navigation.appleMaps],
    ["Waze", place.navigation.waze],
  ];
  for (const [label, href] of links) {
    const a = makeEl("a", "mini-btn", label);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    wrap.append(a);
  }
  return wrap;
}

export function initFavoApp(): void {
  const root = document.getElementById("favo-app-root");
  if (!root) return;

  const apiBase = root.dataset.apiBase || DEFAULT_API_BASE;
  const savedToken = (() => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  })();
  const client = new FavoWebClient(apiBase, savedToken);

  const statusBanner = byId<HTMLDivElement>("status-banner");
  const authSection = byId<HTMLElement>("auth-section");
  const appMain = byId<HTMLElement>("app-main");
  const userLabel = byId<HTMLSpanElement>("user-label");

  const viewHive = byId<HTMLElement>("view-hive");
  const viewFriends = byId<HTMLElement>("view-friends");
  const viewFrequent = byId<HTMLElement>("view-frequent");

  const hiveGrid = byId<HTMLDivElement>("hive-grid");
  const groupWorkspace = byId<HTMLElement>("group-workspace");
  const groupTitle = byId<HTMLHeadingElement>("active-group-title");
  const groupMeta = byId<HTMLParagraphElement>("active-group-meta");

  const panelMeetups = byId<HTMLElement>("panel-meetups");
  const panelChat = byId<HTMLElement>("panel-chat");
  const panelSessions = byId<HTMLElement>("panel-sessions");
  const panelPlaces = byId<HTMLElement>("panel-places");
  const panelModules = byId<HTMLElement>("panel-modules");
  const lineageBanner = byId<HTMLDivElement>("group-lineage-banner");

  let groups: GroupSummary[] = [];
  let activeGroup: GroupSummary | null = null;
  let activeMeetups: MeetupItem[] = [];
  let activeMeetupId: string | null = null;
  let knownPlaces: PlaceView[] = [];
  let mapSearchResults: MapSearchResult[] = [];
  let activeSocket: WebSocket | null = null;

  function setStatus(message: string, tone: "info" | "ok" | "error" = "info"): void {
    statusBanner.textContent = message;
    statusBanner.dataset.tone = tone;
    statusBanner.hidden = false;
  }

  function handleError(err: unknown): void {
    if (err instanceof FavoApiError) {
      setStatus(`Erro da API (${err.status}): ${err.code}`, "error");
      return;
    }
    setStatus(
      "Não foi possível conectar à API local (verifique se `npm run dev:api` está rodando).",
      "error",
    );
  }

  function saveToken(token: string | null): void {
    client.setToken(token);
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {}
  }

  function switchTopView(target: "hive" | "friends" | "frequent"): void {
    viewHive.hidden = target !== "hive";
    viewFriends.hidden = target !== "friends";
    viewFrequent.hidden = target !== "frequent";

    for (const key of ["hive", "friends", "frequent"] as const) {
      byId<HTMLButtonElement>(`nav-tab-${key}`).setAttribute(
        "aria-selected",
        String(key === target),
      );
    }

    if (target === "friends") void loadFriends();
    if (target === "frequent") void loadOverallFrequentPlaces();
  }

  function switchGroupTab(target: "meetups" | "chat" | "sessions" | "places" | "modules"): void {
    panelMeetups.hidden = target !== "meetups";
    panelChat.hidden = target !== "chat";
    panelSessions.hidden = target !== "sessions";
    panelPlaces.hidden = target !== "places";
    panelModules.hidden = target !== "modules";

    for (const key of ["meetups", "chat", "sessions", "places", "modules"] as const) {
      byId<HTMLButtonElement>(`group-tab-${key}`).setAttribute(
        "aria-selected",
        String(key === target),
      );
    }

    if (target === "chat") void loadChat();
    if (target === "sessions") void loadSessionsAndHistory();
    if (target === "places") void loadGroupPlaces();
    if (target === "modules") void loadModulesAndStats();
  }

  function renderHive(): void {
    clear(hiveGrid);
    if (groups.length === 0) {
      hiveGrid.append(
        makeEl(
          "p",
          "",
          "Nenhum favo ainda. Crie o primeiro grupo abaixo para acender sua colmeia.",
        ),
      );
      groupWorkspace.hidden = true;
      return;
    }

    for (const group of groups) {
      const btn = makeEl("button", "niche-tile");
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(activeGroup?.id === group.id));
      btn.append(createBeeNicheSvg(group.preset));
      btn.append(makeEl("strong", "", group.name));
      btn.append(
        makeEl(
          "small",
          "",
          `${presetLabel(group.preset)} · ${group.visibility === "open" ? "aberto" : "fechado"}`,
        ),
      );
      btn.addEventListener("click", () => {
        void selectGroup(group).then(() => {
          // No celular a sala fica abaixo dos formulários: leva o usuário até ela.
          const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          groupWorkspace.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
        });
      });
      hiveGrid.append(btn);
    }
  }

  async function selectGroup(group: GroupSummary): Promise<void> {
    activeGroup = group;
    activeMeetupId = null;
    renderHive();

    groupWorkspace.hidden = false;
    groupTitle.textContent = group.name;
    const moduleNames = group.enabledModules.map(
      (key) => MODULE_CATALOG[key as ModuleKey]?.namePtBr ?? key,
    );
    groupMeta.textContent = `${group.description || "Sem descrição"}. ${presetLabel(group.preset)}, ${
      group.visibility === "open" ? "grupo aberto" : "grupo fechado"
    }. Módulos: ${moduleNames.join(", ")}.`;

    if (activeSocket) {
      activeSocket.close();
      activeSocket = null;
    }
    activeSocket = client.connectGroupSocket(group.id, null, () => {
      if (!panelChat.hidden) void loadChat();
    });

    await Promise.all([
      loadKnownPlacesForGroup(group.id),
      loadMeetups(),
      loadGroupLineage(group.id),
    ]);
    if (!panelChat.hidden) await loadChat();
    if (!panelSessions.hidden) await loadSessionsAndHistory();
    if (!panelPlaces.hidden) await loadGroupPlaces();
    if (!panelModules.hidden) await loadModulesAndStats();
  }

  async function loadGroupLineage(groupId: string): Promise<void> {
    clear(lineageBanner);
    lineageBanner.hidden = true;
    try {
      const lineage = await client.getGroupLineage(groupId);
      if (lineage.mergedInto) {
        lineageBanner.dataset.tone = "info";
        lineageBanner.append(
          makeEl(
            "span",
            "",
            `Este favo foi arquivado em modo só-leitura após mesclagem em "${lineage.mergedInto.name}". `,
          ),
        );
        const jumpBtn = makeEl("button", "mini-btn", "Abrir 3º grupo unificado");
        jumpBtn.type = "button";
        const targetId = lineage.mergedInto.id;
        jumpBtn.addEventListener("click", () => {
          const found = groups.find((g) => g.id === targetId);
          if (found) void selectGroup(found);
        });
        lineageBanner.append(jumpBtn);
        lineageBanner.hidden = false;
      } else if (lineage.mergedFrom) {
        lineageBanner.dataset.tone = "ok";
        lineageBanner.textContent = `Favo unificado de "${lineage.mergedFrom.sourceGroupA.name}" + "${lineage.mergedFrom.sourceGroupB.name}" (histórico, locais e estatísticas preservados).`;
        lineageBanner.hidden = false;
      }
    } catch {
      // Silencioso caso o grupo ainda não tenha linhagem
    }
  }

  function refreshMergeSelectors(): void {
    const selA = byId<HTMLSelectElement>("merge-group-a");
    const selB = byId<HTMLSelectElement>("merge-group-b");
    const activeGroups = groups.filter((g) => g.status === "active");
    for (const sel of [selA, selB]) {
      clear(sel);
      for (const g of activeGroups) {
        const opt = makeEl("option", "", g.name);
        opt.value = g.id;
        sel.append(opt);
      }
    }
    if (activeGroups.length >= 2 && activeGroups[1]) {
      selB.value = activeGroups[1].id;
    }
  }

  async function loadMergeProposals(): Promise<void> {
    const ul = byId<HTMLUListElement>("merge-proposals-list");
    clear(ul);
    try {
      const res = await client.listMergeProposals();
      if (res.proposals.length === 0) {
        ul.append(makeEl("li", "list-card", "Nenhuma proposta de mesclagem registrada."));
        return;
      }
      for (const prop of res.proposals) {
        const li = makeEl("li", "list-card");
        li.append(
          makeEl(
            "strong",
            "",
            `${prop.sourceGroupAName} + ${prop.sourceGroupBName} → ${prop.newName} (${prop.status})`,
          ),
        );
        if (prop.canApprove) {
          const actions = makeEl("div", "inline-actions");
          const approveBtn = makeEl("button", "mini-btn", "Aprovar mesclagem");
          approveBtn.type = "button";
          approveBtn.addEventListener("click", async () => {
            try {
              await client.respondMergeProposal(prop.id, "approve");
              setStatus("Mesclagem aprovada e 3º grupo criado!", "ok");
              const gRes = await client.listGroups();
              groups = gRes.groups;
              renderHive();
              refreshMergeSelectors();
              await loadMergeProposals();
            } catch (err) {
              handleError(err);
            }
          });
          const rejectBtn = makeEl("button", "mini-btn", "Rejeitar");
          rejectBtn.type = "button";
          rejectBtn.addEventListener("click", async () => {
            try {
              await client.respondMergeProposal(prop.id, "reject");
              setStatus("Proposta rejeitada.", "info");
              await loadMergeProposals();
            } catch (err) {
              handleError(err);
            }
          });
          actions.append(approveBtn, rejectBtn);
          li.append(actions);
        }
        ul.append(li);
      }
    } catch {
      // Sem propostas disponíveis
    }
  }

  function refreshModuleEntrySelectors(): void {
    if (!activeGroup) return;
    const meetupSel = byId<HTMLSelectElement>("mod-meetup-select");
    const modSel = byId<HTMLSelectElement>("mod-key-select");
    const prevMeetup = meetupSel.value;
    const prevMod = modSel.value;
    clear(meetupSel);
    for (const m of activeMeetups) {
      const opt = makeEl("option", "", m.title);
      opt.value = m.id;
      meetupSel.append(opt);
    }
    if (prevMeetup && activeMeetups.some((m) => m.id === prevMeetup)) {
      meetupSel.value = prevMeetup;
    }

    const enabledEntryModules = activeGroup.enabledModules.filter((k) =>
      ENTRY_MODULE_KEYS.includes(k as (typeof ENTRY_MODULE_KEYS)[number]),
    ) as ModuleKey[];
    clear(modSel);
    for (const key of enabledEntryModules) {
      const opt = makeEl("option", "", MODULE_CATALOG[key]?.namePtBr ?? key);
      opt.value = key;
      modSel.append(opt);
    }
    if (prevMod && enabledEntryModules.includes(prevMod as ModuleKey)) {
      modSel.value = prevMod;
    }
    syncDynamicModuleForm();
  }

  function syncDynamicModuleForm(): void {
    const modSel = byId<HTMLSelectElement>("mod-key-select");
    const fieldsEl = byId<HTMLDivElement>("mod-dynamic-fields");
    const catalogBar = byId<HTMLDivElement>("mod-catalog-bar");
    const catalogResults = byId<HTMLUListElement>("mod-catalog-results");
    clear(catalogResults);
    const key = modSel.value as ModuleKey | "";
    if (!key) {
      clear(fieldsEl);
      catalogBar.hidden = true;
      fieldsEl.append(
        makeEl(
          "small",
          "",
          "Ative pelo menos um módulo de registro acima (ex.: Magic, Cinema, Clube do livro) para registrar sessões.",
        ),
      );
      return;
    }
    renderDynamicModuleFields(fieldsEl, key);
    catalogBar.hidden = getCatalogSourceForModule(key) === null;
  }

  async function loadModulesAndStats(): Promise<void> {
    if (!activeGroup) return;
    renderGroupModulesCheckboxes(
      byId<HTMLDivElement>("group-modules-checkboxes"),
      activeGroup.enabledModules,
    );
    refreshModuleEntrySelectors();

    const meetupId = byId<HTMLSelectElement>("mod-meetup-select").value;
    const entriesUl = byId<HTMLUListElement>("module-entries-list");
    clear(entriesUl);
    if (meetupId) {
      try {
        const res = await client.listModuleEntries(meetupId);
        if (res.entries.length === 0) {
          entriesUl.append(
            makeEl("li", "list-card", "Nenhum registro modular nesta sessão ainda."),
          );
        } else {
          for (const entry of res.entries) {
            const li = makeEl("li", "list-card");
            const row = makeEl("div", "row-between");
            row.append(makeEl("strong", "", formatModuleEntrySummary(entry)));
            const delBtn = makeEl("button", "mini-btn", "Remover");
            delBtn.type = "button";
            delBtn.addEventListener("click", async () => {
              try {
                await client.deleteModuleEntry(meetupId, entry.id);
                setStatus("Registro removido.", "info");
                await loadModulesAndStats();
              } catch (err) {
                handleError(err);
              }
            });
            row.append(delBtn);
            li.append(row, makeEl("small", "", `Registrado por ${entry.authorName}`));
            entriesUl.append(li);
          }
        }
      } catch (err) {
        handleError(err);
      }
    } else {
      entriesUl.append(makeEl("li", "list-card", "Crie um encontro para registrar módulos."));
    }

    try {
      const statsRes = await client.getGroupStats(activeGroup.id);
      renderConsolidatedStats(byId<HTMLDivElement>("group-stats-content"), statsRes.stats);
    } catch (err) {
      handleError(err);
    }
  }

  async function loadKnownPlacesForGroup(groupId: string): Promise<void> {
    const res = await client.listKnownPlaces(groupId);
    knownPlaces = res.places;
    const selectMeetupPlace = byId<HTMLSelectElement>("meetup-place-select");
    const selectNotePlace = byId<HTMLSelectElement>("place-note-select");
    for (const sel of [selectMeetupPlace, selectNotePlace]) {
      clear(sel);
      if (sel === selectMeetupPlace) {
        const opt = makeEl("option", "", "Abrir votação de locais (sem local fixo)");
        opt.value = "";
        sel.append(opt);
      }
      for (const place of knownPlaces) {
        const opt = makeEl(
          "option",
          "",
          `${place.name} (${place.privacy === "private" ? "privado" : "público"})`,
        );
        opt.value = place.id;
        sel.append(opt);
      }
    }
  }

  async function loadMeetups(): Promise<void> {
    if (!activeGroup) return;
    const res = await client.listMeetups(activeGroup.id);
    activeMeetups = res.meetups;

    const listEl = byId<HTMLUListElement>("meetups-list");
    clear(listEl);

    const chatFilter = byId<HTMLSelectElement>("chat-meetup-filter");
    const sessionSelect = byId<HTMLSelectElement>("session-meetup-select");
    clear(chatFilter);
    clear(sessionSelect);
    const generalOpt = makeEl("option", "", "Canal geral do grupo");
    generalOpt.value = "";
    chatFilter.append(generalOpt);

    if (activeMeetups.length === 0) {
      listEl.append(makeEl("li", "list-card", "Nenhum encontro marcado neste favo ainda."));
      return;
    }

    if (!activeMeetupId) {
      activeMeetupId = activeMeetups[0]?.id ?? null;
    }

    for (const meetup of activeMeetups) {
      const opt1 = makeEl("option", "", `Encontro: ${meetup.title}`);
      opt1.value = meetup.id;
      chatFilter.append(opt1);

      const opt2 = makeEl("option", "", `${meetup.title} (${meetup.status})`);
      opt2.value = meetup.id;
      if (meetup.id === activeMeetupId) opt2.selected = true;
      sessionSelect.append(opt2);

      const li = makeEl("li", "list-card");
      const head = makeEl("div", "row-between");
      head.append(makeEl("strong", "", meetup.title));
      head.append(
        makeEl("span", "pill", meetup.status === "voting" ? "Votação aberta" : meetup.status),
      );
      li.append(head);

      const dt = new Date(meetup.startsAt).toLocaleString("pt-BR");
      li.append(
        makeEl(
          "small",
          "",
          `${dt} · Vou: ${meetup.rsvpCounts.going} · Talvez: ${meetup.rsvpCounts.maybe} · Não vou: ${meetup.rsvpCounts.notGoing}`,
        ),
      );

      if (meetup.place) {
        li.append(
          makeEl(
            "p",
            "",
            `Local: ${meetup.place.name}${meetup.place.formattedAddress ? ` — ${meetup.place.formattedAddress}` : ""}`,
          ),
        );
        const nav = renderNavigationLinks(meetup.place);
        if (nav) li.append(nav);
      }

      // Botões de RSVP
      const rsvpRow = makeEl("div", "inline-actions");
      const rsvpChoices: Array<["going" | "maybe" | "not_going", string]> = [
        ["going", "Vou"],
        ["maybe", "Talvez"],
        ["not_going", "Não vou"],
      ];
      for (const [val, label] of rsvpChoices) {
        const b = makeEl("button", `mini-btn${meetup.myRsvp === val ? " active" : ""}`, label);
        b.type = "button";
        b.addEventListener("click", async () => {
          try {
            await client.setRsvp(meetup.id, val);
            setStatus(`Presença atualizada para "${label}".`, "ok");
            await loadMeetups();
          } catch (err) {
            handleError(err);
          }
        });
        rsvpRow.append(b);
      }

      const voteBtn = makeEl("button", "mini-btn", "Abrir votação / propostas");
      voteBtn.type = "button";
      voteBtn.addEventListener("click", () => {
        activeMeetupId = meetup.id;
        void loadProposalsForMeetup(meetup);
      });
      rsvpRow.append(voteBtn);

      li.append(rsvpRow);
      listEl.append(li);
    }

    const activeObj = activeMeetups.find((m) => m.id === activeMeetupId) ?? activeMeetups[0];
    if (activeObj) {
      await loadProposalsForMeetup(activeObj);
    }
  }

  async function loadProposalsForMeetup(meetup: MeetupItem): Promise<void> {
    const box = byId<HTMLDivElement>("voting-box");
    clear(box);
    box.append(makeEl("h3", "", `Votação de locais — ${meetup.title}`));

    // Form para propor local conhecido
    const propForm = makeEl("form", "inline-actions");
    const sel = makeEl("select");
    sel.style.minHeight = "40px";
    sel.setAttribute("aria-label", "Escolher local para propor");
    for (const p of knownPlaces) {
      const opt = makeEl("option", "", p.name);
      opt.value = p.id;
      sel.append(opt);
    }
    const propBtn = makeEl("button", "mini-btn", "Propor local");
    propBtn.type = "submit";
    propForm.append(sel, propBtn);
    propForm.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (!sel.value) return;
      try {
        await client.proposePlace(meetup.id, sel.value);
        setStatus("Local proposto para votação.", "ok");
        await loadProposalsForMeetup(meetup);
      } catch (err) {
        handleError(err);
      }
    });
    box.append(propForm);

    const data = await client.listProposals(meetup.id);
    const ul = makeEl("ul", "item-list");
    if (data.proposals.length === 0) {
      ul.append(
        makeEl(
          "li",
          "list-card",
          "Nenhuma proposta ainda. Salve um local no mapa ou proponha acima.",
        ),
      );
    } else {
      for (const prop of data.proposals) {
        const li = makeEl(
          "li",
          `list-card${data.summary.leaderIds.includes(prop.id) ? " pinned" : ""}`,
        );
        const row = makeEl("div", "row-between");
        row.append(
          makeEl(
            "strong",
            "",
            `${prop.place.name} (${prop.votes} voto${prop.votes === 1 ? "" : "s"})`,
          ),
        );

        const voteToggle = makeEl(
          "button",
          `mini-btn${prop.votedByMe ? " active" : ""}`,
          prop.votedByMe ? "Remover voto" : "Votar (topo ir)",
        );
        voteToggle.type = "button";
        voteToggle.addEventListener("click", async () => {
          try {
            if (prop.votedByMe) await client.unvoteProposal(meetup.id, prop.id);
            else await client.voteProposal(meetup.id, prop.id);
            await loadProposalsForMeetup(meetup);
          } catch (err) {
            handleError(err);
          }
        });
        row.append(voteToggle);
        li.append(row);

        const nav = renderNavigationLinks(prop.place);
        if (nav) li.append(nav);
        ul.append(li);
      }
    }
    box.append(ul);

    if (data.proposals.length > 0 && meetup.status === "voting") {
      const closeRow = makeEl("div", "inline-actions");
      if (data.summary.isTie) {
        for (const leaderId of data.summary.leaderIds) {
          const leader = data.proposals.find((p) => p.id === leaderId);
          if (!leader) continue;
          const tieBtn = makeEl("button", "mini-btn", `Desempatar: ${leader.place.name}`);
          tieBtn.type = "button";
          tieBtn.addEventListener("click", async () => {
            try {
              await client.closeVoting(meetup.id, leader.id);
              setStatus(`Votação encerrada: ${leader.place.name} escolhido!`, "ok");
              await loadMeetups();
            } catch (err) {
              handleError(err);
            }
          });
          closeRow.append(tieBtn);
        }
      } else if (data.summary.winnerProposalId) {
        const closeBtn = makeEl(
          "button",
          "mini-btn active",
          "Encerrar votação e confirmar vencedor",
        );
        closeBtn.type = "button";
        closeBtn.addEventListener("click", async () => {
          try {
            await client.closeVoting(meetup.id);
            setStatus("Votação encerrada e local confirmado!", "ok");
            await loadMeetups();
          } catch (err) {
            handleError(err);
          }
        });
        closeRow.append(closeBtn);
      }
      box.append(closeRow);
    }
  }

  async function loadChat(): Promise<void> {
    if (!activeGroup) return;
    const filterMeetupId = byId<HTMLSelectElement>("chat-meetup-filter").value || null;
    const data = await client.listMessages(activeGroup.id, filterMeetupId);

    const pinsEl = byId<HTMLUListElement>("pinned-messages-list");
    const msgsEl = byId<HTMLUListElement>("chat-messages-list");
    clear(pinsEl);
    clear(msgsEl);

    if (data.pinnedMessages.length === 0) {
      pinsEl.append(makeEl("li", "list-card", "Nenhuma mensagem fixada neste canal."));
    } else {
      for (const msg of data.pinnedMessages) {
        const li = makeEl("li", "list-card pinned");
        li.append(makeEl("strong", "", `Fixada · ${msg.author.displayName}`));
        li.append(makeEl("p", "", msg.body));
        pinsEl.append(li);
      }
    }

    if (data.messages.length === 0) {
      msgsEl.append(makeEl("li", "list-card", "Nenhuma mensagem ainda. Mande a primeira!"));
    } else {
      for (const msg of data.messages) {
        const li = makeEl("li", `list-card${msg.isPinned ? " pinned" : ""}`);
        const top = makeEl("div", "row-between");
        top.append(makeEl("strong", "", `${msg.author.displayName} (@${msg.author.handle})`));
        const pinBtn = makeEl("button", "mini-btn", msg.isPinned ? "Desafixar" : "Fixar");
        pinBtn.type = "button";
        pinBtn.addEventListener("click", async () => {
          if (!activeGroup) return;
          try {
            if (msg.isPinned) await client.unpinMessage(activeGroup.id, msg.id);
            else await client.pinMessage(activeGroup.id, msg.id);
            await loadChat();
          } catch (err) {
            handleError(err);
          }
        });
        top.append(pinBtn);
        li.append(top);
        li.append(makeEl("p", "", msg.body));
        msgsEl.append(li);
      }
    }
  }

  async function loadSessionsAndHistory(): Promise<void> {
    if (!activeGroup) return;
    const meetupId = byId<HTMLSelectElement>("session-meetup-select").value;
    if (meetupId) {
      const detail = await client.getSession(meetupId);
      byId<HTMLTextAreaElement>("minutes-input").value = detail.minutes?.bodyMarkdown ?? "";
      const notesList = byId<HTMLUListElement>("session-notes-list");
      clear(notesList);
      if (detail.myPrivateNote) {
        const li = makeEl("li", "list-card pinned");
        li.append(makeEl("strong", "", "Minha nota privada (só você vê)"));
        li.append(makeEl("p", "", detail.myPrivateNote.body));
        notesList.append(li);
      }
      for (const n of detail.groupNotes) {
        const li = makeEl("li", "list-card");
        li.append(makeEl("strong", "", `${n.authorName} · nota da sessão`));
        li.append(makeEl("p", "", n.body));
        notesList.append(li);
      }
      if (notesList.childElementCount === 0) {
        notesList.append(makeEl("li", "list-card", "Nenhuma nota registrada nesta sessão."));
      }
    }

    const hist = await client.getGroupHistory(activeGroup.id);
    const histEl = byId<HTMLUListElement>("group-history-list");
    clear(histEl);
    if (hist.sessions.length === 0) {
      histEl.append(makeEl("li", "list-card", "Sem sessões no histórico ainda."));
    } else {
      for (const s of hist.sessions) {
        const li = makeEl("li", "list-card");
        li.append(
          makeEl(
            "strong",
            "",
            `${s.title} — ${s.placeName ?? "Local em aberto"} (${new Date(s.startsAt).toLocaleDateString("pt-BR")})`,
          ),
        );
        li.append(
          makeEl(
            "small",
            "",
            `Notas do grupo: ${s.groupNotesCount} · Sua nota privada: ${s.hasMyPrivateNote ? "sim" : "não"}`,
          ),
        );
        if (s.minutesMarkdown) {
          li.append(makeEl("p", "", s.minutesMarkdown.slice(0, 180)));
        }
        histEl.append(li);
      }
    }
  }

  async function loadGroupPlaces(): Promise<void> {
    if (!activeGroup) return;
    const freq = await client.getFrequentPlaces(activeGroup.id);
    const freqList = byId<HTMLUListElement>("group-frequent-list");
    clear(freqList);
    if (freq.places.length === 0) {
      freqList.append(makeEl("li", "list-card", "Nenhum local visitado neste grupo ainda."));
    } else {
      for (const item of freq.places) {
        const li = makeEl("li", "list-card");
        li.append(
          makeEl(
            "strong",
            "",
            `${item.place.name} — ${item.visitCount} visita${item.visitCount === 1 ? "" : "s"}`,
          ),
        );
        const nav = renderNavigationLinks(item.place);
        if (nav) li.append(nav);
        freqList.append(li);
      }
    }

    const selectedPlaceId = byId<HTMLSelectElement>("place-note-select").value;
    if (selectedPlaceId) {
      await loadPlaceNotes(selectedPlaceId);
    }
  }

  async function loadPlaceNotes(placeId: string): Promise<void> {
    const notesEl = byId<HTMLUListElement>("place-notes-list");
    clear(notesEl);
    const data = await client.listPlaceNotes(placeId, activeGroup?.id);
    for (const p of data.personalNotes) {
      const li = makeEl("li", "list-card pinned");
      li.append(
        makeEl("strong", "", `Nota pessoal privada${p.sentiment ? ` · ${p.sentiment}` : ""}`),
      );
      li.append(makeEl("p", "", p.body));
      notesEl.append(li);
    }
    for (const g of data.groupNotes) {
      const li = makeEl("li", "list-card");
      li.append(
        makeEl("strong", "", `${g.authorName} (grupo)${g.sentiment ? ` · ${g.sentiment}` : ""}`),
      );
      li.append(makeEl("p", "", g.body));
      notesEl.append(li);
    }
    if (notesEl.childElementCount === 0) {
      notesEl.append(makeEl("li", "list-card", "Nenhuma nota salva para este local ainda."));
    }
  }

  async function loadFriends(): Promise<void> {
    const data = await client.listFriends();
    const listEl = byId<HTMLUListElement>("friends-list");
    clear(listEl);

    for (const req of data.incomingPending) {
      const li = makeEl("li", "list-card pinned");
      const row = makeEl("div", "row-between");
      row.append(makeEl("strong", "", `Pedido de ${req.displayName} (@${req.handle})`));
      const actions = makeEl("div", "inline-actions");
      const accept = makeEl("button", "mini-btn active", "Aceitar");
      accept.type = "button";
      accept.addEventListener("click", async () => {
        await client.respondFriend(req.friendshipId, "accept");
        setStatus("Amizade aceita!", "ok");
        await loadFriends();
      });
      const decline = makeEl("button", "mini-btn", "Recusar");
      decline.type = "button";
      decline.addEventListener("click", async () => {
        await client.respondFriend(req.friendshipId, "decline");
        await loadFriends();
      });
      actions.append(accept, decline);
      row.append(actions);
      li.append(row);
      listEl.append(li);
    }

    for (const friend of data.accepted) {
      const li = makeEl("li", "list-card");
      li.append(makeEl("strong", "", `${friend.displayName} (@${friend.handle})`));
      listEl.append(li);
    }

    for (const out of data.outgoingPending) {
      const li = makeEl("li", "list-card");
      li.append(
        makeEl("small", "", `Pedido enviado para ${out.displayName} (@${out.handle}) — pendente`),
      );
      listEl.append(li);
    }

    if (listEl.childElementCount === 0) {
      listEl.append(
        makeEl(
          "li",
          "list-card",
          "Nenhum amigo conectado ainda. Envie um pedido ou gere um link de convite.",
        ),
      );
    }
  }

  async function loadOverallFrequentPlaces(): Promise<void> {
    const data = await client.getFrequentPlaces();
    const listEl = byId<HTMLUListElement>("overall-frequent-list");
    clear(listEl);
    if (data.places.length === 0) {
      listEl.append(
        makeEl(
          "li",
          "list-card",
          "Seus lugares mais frequentados aparecerão aqui conforme você marcar encontros.",
        ),
      );
      return;
    }
    for (const item of data.places) {
      const li = makeEl("li", "list-card");
      li.append(
        makeEl(
          "strong",
          "",
          `${item.place.name} — ${item.visitCount} visita${item.visitCount === 1 ? "" : "s"}`,
        ),
      );
      if (item.place.formattedAddress) {
        li.append(makeEl("small", "", item.place.formattedAddress));
      }
      const nav = renderNavigationLinks(item.place);
      if (nav) li.append(nav);
      listEl.append(li);
    }
  }

  async function enterLoggedInState(user: UserProfile): Promise<void> {
    authSection.hidden = true;
    appMain.hidden = false;
    userLabel.textContent = `${user.displayName} (@${user.handle})`;
    const gRes = await client.listGroups();
    groups = gRes.groups;
    renderHive();
    refreshMergeSelectors();
    void loadMergeProposals();
    if (groups[0]) {
      await selectGroup(groups[0]);
    }
  }

  function enterLoggedOutState(): void {
    groups = [];
    activeGroup = null;
    if (activeSocket) {
      activeSocket.close();
      activeSocket = null;
    }
    authSection.hidden = false;
    appMain.hidden = true;
  }

  // Event listeners — Auth
  byId<HTMLFormElement>("login-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const form = ev.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    try {
      const res = await client.login({
        email: String(fd.get("email") ?? ""),
        password: String(fd.get("password") ?? ""),
      });
      saveToken(res.token);
      setStatus("Sessão iniciada.", "ok");
      await enterLoggedInState(res.user);
    } catch (err) {
      handleError(err);
    }
  });

  byId<HTMLFormElement>("register-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const form = ev.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    try {
      const res = await client.register({
        displayName: String(fd.get("displayName") ?? ""),
        handle: String(fd.get("handle") ?? ""),
        email: String(fd.get("email") ?? ""),
        password: String(fd.get("password") ?? ""),
      });
      saveToken(res.token);
      setStatus("Conta criada na colmeia!", "ok");
      await enterLoggedInState(res.user);
    } catch (err) {
      handleError(err);
    }
  });

  byId<HTMLButtonElement>("logout-btn").addEventListener("click", async () => {
    try {
      await client.logout();
    } catch {}
    saveToken(null);
    enterLoggedOutState();
    setStatus("Sessão encerrada.", "info");
  });

  // Top nav tabs
  byId<HTMLButtonElement>("nav-tab-hive").addEventListener("click", () => switchTopView("hive"));
  byId<HTMLButtonElement>("nav-tab-friends").addEventListener("click", () =>
    switchTopView("friends"),
  );
  byId<HTMLButtonElement>("nav-tab-frequent").addEventListener("click", () =>
    switchTopView("frequent"),
  );

  // Group tabs
  byId<HTMLButtonElement>("group-tab-meetups").addEventListener("click", () =>
    switchGroupTab("meetups"),
  );
  byId<HTMLButtonElement>("group-tab-chat").addEventListener("click", () => switchGroupTab("chat"));
  byId<HTMLButtonElement>("group-tab-sessions").addEventListener("click", () =>
    switchGroupTab("sessions"),
  );
  byId<HTMLButtonElement>("group-tab-places").addEventListener("click", () =>
    switchGroupTab("places"),
  );
  byId<HTMLButtonElement>("group-tab-modules").addEventListener("click", () =>
    switchGroupTab("modules"),
  );

  // Merge two groups (#16)
  byId<HTMLFormElement>("merge-groups-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const form = ev.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    try {
      const res = await client.createMergeProposal({
        sourceGroupAId: String(fd.get("sourceGroupAId") ?? ""),
        sourceGroupBId: String(fd.get("sourceGroupBId") ?? ""),
        newName: String(fd.get("newName") ?? ""),
        newVisibility: "closed",
        newPreset: String(fd.get("newPreset") ?? "custom") as GroupPreset,
      });
      form.reset();
      if (res.status === "approved" && res.newGroup) {
        setStatus(`3º grupo "${res.newGroup.name}" criado e originais arquivados!`, "ok");
        const gRes = await client.listGroups();
        groups = gRes.groups;
        renderHive();
        refreshMergeSelectors();
        const created = groups.find((g) => g.id === res.newGroup?.id);
        if (created) await selectGroup(created);
      } else {
        setStatus("Proposta enviada para aprovação de um admin do Grupo B!", "info");
      }
      await loadMergeProposals();
    } catch (err) {
      handleError(err);
    }
  });

  // Update group modules (#13)
  byId<HTMLFormElement>("group-modules-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (!activeGroup) return;
    const fd = new FormData(ev.currentTarget as HTMLFormElement);
    const enabledModules = fd.getAll("enabledModules").map(String) as ModuleKey[];
    if (enabledModules.length === 0) {
      setStatus("Selecione ao menos um módulo ativo.", "error");
      return;
    }
    try {
      const updated = await client.updateGroupModules(activeGroup.id, { enabledModules });
      activeGroup = { ...activeGroup, enabledModules: updated.enabledModules };
      groups = groups.map((g) => (g.id === activeGroup?.id ? activeGroup : g));
      groupMeta.textContent = `${activeGroup.visibility === "open" ? "Grupo aberto" : "Grupo fechado"} · Módulos: ${activeGroup.enabledModules.join(", ")}`;
      setStatus("Módulos do favo atualizados!", "ok");
      await loadModulesAndStats();
    } catch (err) {
      handleError(err);
    }
  });

  byId<HTMLSelectElement>("mod-meetup-select").addEventListener("change", () => {
    void loadModulesAndStats();
  });
  byId<HTMLSelectElement>("mod-key-select").addEventListener("change", () => {
    syncDynamicModuleForm();
  });

  // External catalog autocomplete (#14, #15)
  byId<HTMLButtonElement>("mod-catalog-search-btn").addEventListener("click", async () => {
    const modKey = byId<HTMLSelectElement>("mod-key-select").value as ModuleKey;
    const source = getCatalogSourceForModule(modKey);
    const query = byId<HTMLInputElement>("mod-catalog-query").value.trim();
    if (!source || query.length < 2) return;
    try {
      const res = await client.searchCatalog(source, query);
      const ul = byId<HTMLUListElement>("mod-catalog-results");
      clear(ul);
      for (const item of res.items.slice(0, 5)) {
        const li = makeEl("li", "list-card");
        const row = makeEl("div", "row-between");
        row.append(makeEl("strong", "", item.title));
        const pickBtn = makeEl("button", "mini-btn", "Preencher");
        pickBtn.type = "button";
        pickBtn.addEventListener("click", () => {
          const form = byId<HTMLFormElement>("module-entry-form");
          const setVal = (name: string, val: string) => {
            const input = form.querySelector<HTMLInputElement>(`[name="${name}"]`);
            if (input) input.value = val;
          };
          if (modKey === "magic_matches") setVal("p1Deck", item.title);
          if (modKey === "board_games") setVal("gameTitle", item.title);
          if (modKey === "movie_ratings") {
            setVal("movieTitle", item.title);
            if (item.year) setVal("releaseYear", String(item.year));
          }
          if (modKey === "book_club") {
            setVal("bookTitle", item.title);
            if (item.subtitle) setVal("author", item.subtitle);
          }
          clear(ul);
        });
        row.append(pickBtn);
        li.append(row);
        if (item.subtitle) li.append(makeEl("small", "", item.subtitle));
        ul.append(li);
      }
    } catch (err) {
      handleError(err);
    }
  });

  // Create module entry (#13, #14, #15)
  byId<HTMLFormElement>("module-entry-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const meetupId = byId<HTMLSelectElement>("mod-meetup-select").value;
    const moduleKey = byId<HTMLSelectElement>("mod-key-select").value as ModuleKey;
    if (!meetupId || !moduleKey) return;
    const form = ev.currentTarget as HTMLFormElement;
    const payload = extractModulePayloadFromForm(moduleKey, new FormData(form));
    try {
      await client.createModuleEntry(meetupId, moduleKey, payload);
      setStatus("Registro modular salvo na sessão!", "ok");
      await loadModulesAndStats();
    } catch (err) {
      handleError(err);
    }
  });

  // Create group
  byId<HTMLFormElement>("create-group-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const form = ev.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    const visibility = String(fd.get("visibility") ?? "closed") as "closed" | "open";
    try {
      const created = await client.createGroup({
        name: String(fd.get("name") ?? ""),
        description: String(fd.get("description") ?? ""),
        visibility,
        openJoinMode: "instant",
        isPublicListing: visibility === "open",
        preset: String(fd.get("preset") ?? "custom") as GroupPreset,
      });
      form.reset();
      groups = [created, ...groups];
      refreshMergeSelectors();
      setStatus(`Favo "${created.name}" criado!`, "ok");
      await selectGroup(created);
    } catch (err) {
      handleError(err);
    }
  });

  // Create meetup
  byId<HTMLFormElement>("create-meetup-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (!activeGroup) return;
    const form = ev.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    const startsLocal = String(fd.get("startsAt") ?? "");
    const startsIso = startsLocal ? new Date(startsLocal).toISOString() : new Date().toISOString();
    const placeId = String(fd.get("selectedPlaceId") ?? "") || null;
    try {
      await client.createMeetup(activeGroup.id, {
        title: String(fd.get("title") ?? ""),
        startsAt: startsIso,
        selectedPlaceId: placeId,
      });
      form.reset();
      setStatus("Encontro criado!", "ok");
      await loadMeetups();
    } catch (err) {
      handleError(err);
    }
  });

  // Map search & quick-save place
  byId<HTMLFormElement>("map-search-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const query = byId<HTMLInputElement>("map-search-input").value.trim();
    if (query.length < 2) return;
    try {
      const res = await client.searchMap(query);
      mapSearchResults = res.results;
      const ul = byId<HTMLUListElement>("map-search-results");
      clear(ul);
      for (const item of mapSearchResults) {
        const li = makeEl("li", "list-card");
        const row = makeEl("div", "row-between");
        row.append(makeEl("strong", "", item.name));
        const saveBtn = makeEl("button", "mini-btn", "Salvar local");
        saveBtn.type = "button";
        saveBtn.addEventListener("click", async () => {
          if (!activeGroup) return;
          try {
            await client.createPlace({
              name: item.name,
              privacy: "public",
              provider: item.provider,
              providerPlaceId: item.providerPlaceId,
              formattedAddress: item.formattedAddress,
              latitude: item.latitude,
              longitude: item.longitude,
              category: item.category,
            });
            setStatus(`Local "${item.name}" salvo nos locais conhecidos!`, "ok");
            await loadKnownPlacesForGroup(activeGroup.id);
          } catch (err) {
            handleError(err);
          }
        });
        row.append(saveBtn);
        li.append(row, makeEl("small", "", item.formattedAddress));
        ul.append(li);
      }
    } catch (err) {
      handleError(err);
    }
  });

  // Chat send + channel filter
  byId<HTMLSelectElement>("chat-meetup-filter").addEventListener("change", () => void loadChat());
  byId<HTMLFormElement>("chat-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (!activeGroup) return;
    const input = byId<HTMLInputElement>("chat-input");
    const body = input.value.trim();
    if (!body) return;
    const meetupId = byId<HTMLSelectElement>("chat-meetup-filter").value || null;
    try {
      await client.postMessage(activeGroup.id, body, meetupId);
      input.value = "";
      await loadChat();
    } catch (err) {
      handleError(err);
    }
  });

  // Minutes + Session notes
  byId<HTMLSelectElement>("session-meetup-select").addEventListener("change", () => {
    void loadSessionsAndHistory();
  });
  byId<HTMLFormElement>("minutes-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const meetupId = byId<HTMLSelectElement>("session-meetup-select").value;
    if (!meetupId) return;
    try {
      await client.saveMinutes(meetupId, byId<HTMLTextAreaElement>("minutes-input").value);
      setStatus("Ata da sessão salva!", "ok");
      await loadSessionsAndHistory();
    } catch (err) {
      handleError(err);
    }
  });
  byId<HTMLFormElement>("session-note-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const meetupId = byId<HTMLSelectElement>("session-meetup-select").value;
    if (!meetupId) return;
    const form = ev.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    try {
      await client.saveSessionNote(
        meetupId,
        String(fd.get("visibility") ?? "group") as "group" | "private",
        String(fd.get("body") ?? ""),
      );
      form.reset();
      setStatus("Nota da sessão salva!", "ok");
      await loadSessionsAndHistory();
    } catch (err) {
      handleError(err);
    }
  });

  // Place notes
  byId<HTMLSelectElement>("place-note-select").addEventListener("change", (ev) => {
    const val = (ev.currentTarget as HTMLSelectElement).value;
    if (val) void loadPlaceNotes(val);
  });
  byId<HTMLFormElement>("place-note-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const placeId = byId<HTMLSelectElement>("place-note-select").value;
    if (!placeId) return;
    const form = ev.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    const scope = String(fd.get("scope") ?? "group") as "group" | "personal";
    const sentimentRaw = String(fd.get("sentiment") ?? "");
    try {
      await client.createPlaceNote(placeId, {
        scope,
        groupId: scope === "group" ? (activeGroup?.id ?? null) : null,
        sentiment: sentimentRaw
          ? (sentimentRaw as "positive" | "neutral" | "warning" | "avoid")
          : null,
        body: String(fd.get("body") ?? ""),
      });
      form.reset();
      setStatus("Nota sobre o local salva!", "ok");
      await loadPlaceNotes(placeId);
    } catch (err) {
      handleError(err);
    }
  });

  // Friends actions
  byId<HTMLFormElement>("friend-request-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const input = byId<HTMLInputElement>("friend-handle-input");
    try {
      await client.requestFriend(input.value.trim());
      input.value = "";
      setStatus("Pedido de amizade enviado!", "ok");
      await loadFriends();
    } catch (err) {
      handleError(err);
    }
  });
  byId<HTMLButtonElement>("create-invite-btn").addEventListener("click", async () => {
    try {
      const inv = await client.createFriendInvite();
      byId<HTMLParagraphElement>("invite-output").textContent =
        `Código: ${inv.code} · Link: ${inv.inviteUrl}`;
      setStatus("Link de convite gerado!", "ok");
    } catch (err) {
      handleError(err);
    }
  });
  byId<HTMLFormElement>("redeem-invite-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const input = byId<HTMLInputElement>("invite-code-input");
    try {
      await client.redeemFriendInvite(input.value.trim());
      input.value = "";
      setStatus("Convite resgatado — amizade conectada!", "ok");
      await loadFriends();
    } catch (err) {
      handleError(err);
    }
  });

  // Bootstrap session if token exists
  if (savedToken) {
    client
      .getMe()
      .then((user) => enterLoggedInState(user))
      .catch(() => {
        saveToken(null);
        enterLoggedOutState();
      });
  } else {
    enterLoggedOutState();
  }
}

initFavoApp();
