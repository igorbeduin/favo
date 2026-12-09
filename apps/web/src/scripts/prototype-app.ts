import {
  type CoverKey,
  GROUP_COVERS,
  GROUP_ICONS,
  type GroupIconKey,
  IDENTITIES,
  type IdentityKey,
  createCoverSvg,
  createGoogleIconSvg,
  createGroupIconSvg,
} from "../lib/prototype-assets.js";

type Screen =
  | "login"
  | "home"
  | "search"
  | "notifications"
  | "create-group"
  | "group"
  | "create-meetup";
type GroupTab = "meetup" | "reminders" | "chat" | "places";
type ViewportMode = "mobile" | "mobile-320" | "desktop";
type RsvpChoice = "going" | "maybe" | "not_going" | "pending";
type PollKind = "place" | "date" | "time";

interface ProtoPlace {
  id: string;
  nickname: string;
  locationInput: string;
  isLink: boolean;
}

interface ProtoMember {
  name: string;
  rsvp: RsvpChoice;
}

interface ProtoPollOption {
  id: string;
  label: string;
  voters: string[];
}

interface ProtoPoll {
  id: string;
  kind: PollKind;
  title: string;
  createdBy: string;
  deadlineLabel: string;
  options: ProtoPollOption[];
  closed: boolean;
}

interface ProtoMeetup {
  id: string;
  title: string;
  placeId: string;
  dateIso: string;
  time: string;
  eventNotificationsEnabled: boolean;
  members: ProtoMember[];
  poll: ProtoPoll | null;
}

interface ProtoReminder {
  id: string;
  author: string;
  text: string;
  time: string;
  done: boolean;
}

interface ProtoChatMessage {
  id: string;
  author: string;
  text: string;
  time: string;
  mine: boolean;
}

interface ProtoGroup {
  id: string;
  name: string;
  description: string;
  coverKey: CoverKey;
  customCoverDataUrl: string | null;
  iconKey: GroupIconKey;
  members: string[];
  places: ProtoPlace[];
  meetup: ProtoMeetup | null;
  reminders: ProtoReminder[];
  chat: ProtoChatMessage[];
}

interface ProtoNotification {
  id: string;
  kind: "event" | "rsvp" | "poll" | "reminder" | "group";
  title: string;
  body: string;
  time: string;
  unread: boolean;
  groupId?: string;
}

interface ProtoState {
  identity: IdentityKey;
  viewport: ViewportMode;
  screen: Screen;
  groupTab: GroupTab;
  createGroupStep: 1 | 2 | 3 | 4;
  createMeetupStep: 1 | 2;
  user: { name: string; email: string; provider: "google" | "email" } | null;
  authMode: "login" | "signup";
  searchQuery: string;
  notifOpen: boolean;
  toast: string | null;
  groups: ProtoGroup[];
  activeGroupId: string | null;
  notifications: ProtoNotification[];
  showPollCreator: boolean;
}

const STORAGE_KEY = "favo_mobile_first_proto_v2";
const SUGGESTED_FRIENDS = ["Gabi", "Léo", "Rafa", "Bia", "Caio", "Mari"];
const DISCOVERABLE_GROUPS = [
  {
    id: "disc-1",
    name: "Commander Brasília",
    description: "Mesas casuais de Magic toda sexta na Asa Norte.",
    iconKey: "cards" as GroupIconKey,
    coverKey: "mesa-jogos" as CoverKey,
    members: ["Léo", "Caio", "Rafa"],
    places: [
      {
        id: "dp-1",
        nickname: "Loja da 308 Norte",
        locationInput: "https://maps.google.com/?q=-15.764,-47.882",
        isLink: true,
      },
    ],
  },
  {
    id: "disc-2",
    name: "Clube do Livro Café & Pauta",
    description: "Um livro por mês com debate em cafés tranquilos.",
    iconKey: "book" as GroupIconKey,
    coverKey: "cafe-leitura" as CoverKey,
    members: ["Gabi", "Bia", "Mari"],
    places: [
      {
        id: "dp-2",
        nickname: "Café da Livraria 204",
        locationInput: "CLN 204 Bloco C — mesa grande nos fundos",
        isLink: false,
      },
    ],
  },
  {
    id: "disc-3",
    name: "Cinema de Terça",
    description: "Estreias legendadas e conversa pós-sessão no bar.",
    iconKey: "cinema" as GroupIconKey,
    coverKey: "noite-cinema" as CoverKey,
    members: ["Rafa", "Gabi"],
    places: [
      {
        id: "dp-3",
        nickname: "Cine Brasília",
        locationInput: "https://maps.google.com/?q=-15.819,-47.902",
        isLink: true,
      },
    ],
  },
];

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function formatDatePt(iso: string): string {
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" });
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function isMapsUrl(value: string): boolean {
  return /^https?:\/\/(www\.)?(google\.com\/maps|maps\.google\.com|maps\.app\.goo\.gl|goo\.gl\/maps|waze\.com)/i.test(
    value.trim(),
  );
}

function buildMapLinks(place: ProtoPlace): { mapsUrl: string; wazeUrl: string } | null {
  const raw = place.locationInput.trim();
  if (!raw) return null;
  if (place.isLink || isMapsUrl(raw)) {
    const coordMatch = raw.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
    const wazeUrl = coordMatch
      ? `https://waze.com/ul?ll=${coordMatch[1]},${coordMatch[2]}&navigate=yes`
      : `https://waze.com/ul?q=${encodeURIComponent(place.nickname)}`;
    return { mapsUrl: raw, wazeUrl };
  }
  return {
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(raw)}`,
    wazeUrl: `https://waze.com/ul?q=${encodeURIComponent(raw)}`,
  };
}

function createInitialState(
  identity: IdentityKey = "mel-petroleo",
  viewport: ViewportMode = "mobile",
): ProtoState {
  return {
    identity,
    viewport,
    screen: "login",
    groupTab: "meetup",
    createGroupStep: 1,
    createMeetupStep: 1,
    user: null,
    authMode: "login",
    searchQuery: "",
    notifOpen: false,
    toast: null,
    groups: [],
    activeGroupId: null,
    notifications: [],
    showPollCreator: false,
  };
}

function createDemoState(identity: IdentityKey, viewport: ViewportMode): ProtoState {
  const gId = "demo-group-1";
  const p1: ProtoPlace = {
    id: "p-bar",
    nickname: "Bar do Drink Bom",
    locationInput: "https://maps.google.com/?q=-15.821,-47.901",
    isLink: true,
  };
  const p2: ProtoPlace = {
    id: "p-casa",
    nickname: "Casa do Léo",
    locationInput: "SQN 308 Bloco A — interfone 402",
    isLink: false,
  };
  const satIso = addDaysIso(3);

  return {
    identity,
    viewport,
    screen: "group",
    groupTab: "meetup",
    createGroupStep: 1,
    createMeetupStep: 1,
    user: { name: "Igor", email: "igor@favo.app", provider: "google" },
    authMode: "login",
    searchQuery: "",
    notifOpen: false,
    toast: null,
    activeGroupId: gId,
    showPollCreator: false,
    groups: [
      {
        id: gId,
        name: "Jogatina de Sábado",
        description: "Magic, tabuleiros e conversa boa sem perder o lugar nem o horário.",
        coverKey: "colmeia-mel",
        customCoverDataUrl: null,
        iconKey: "cards",
        members: ["Igor", "Gabi", "Léo", "Rafa"],
        places: [p1, p2],
        meetup: {
          id: "m-demo-1",
          title: "Commander + Catan",
          placeId: p2.id,
          dateIso: satIso,
          time: "19:00",
          eventNotificationsEnabled: true,
          members: [
            { name: "Igor", rsvp: "going" },
            { name: "Gabi", rsvp: "going" },
            { name: "Léo", rsvp: "maybe" },
            { name: "Rafa", rsvp: "pending" },
          ],
          poll: {
            id: "poll-1",
            kind: "place",
            title: "Trocar o lugar ou manter na Casa do Léo?",
            createdBy: "Gabi",
            deadlineLabel: "Hoje às 21:00",
            closed: false,
            options: [
              { id: "opt-1", label: "Manter: Casa do Léo", voters: ["Igor", "Léo"] },
              { id: "opt-2", label: "Mudar: Bar do Drink Bom", voters: ["Gabi"] },
            ],
          },
        },
        reminders: [
          {
            id: "rem-1",
            author: "Léo",
            text: "Tragam refrigerante e gelo!",
            time: "18:10",
            done: false,
          },
          { id: "rem-2", author: "Gabi", text: "Levar 1 deck reserva", time: "18:22", done: true },
        ],
        chat: [
          {
            id: "c-1",
            author: "Gabi",
            text: "Sábado às 19h tá ótimo pra mim!",
            time: "18:05",
            mine: false,
          },
          {
            id: "c-2",
            author: "Léo",
            text: "Sexta tá ruim, mas sábado abro a mesa aqui.",
            time: "18:08",
            mine: false,
          },
          {
            id: "c-3",
            author: "Igor",
            text: "Fechado! Já deixei o lugar e horário marcados.",
            time: "18:12",
            mine: true,
          },
        ],
      },
      {
        id: "demo-group-2",
        name: "Bares & Piqueniques",
        description: "Testar lugares novos e lembrar quais valem repetir.",
        coverKey: "brinde-bar",
        customCoverDataUrl: null,
        iconKey: "drink",
        members: ["Igor", "Gabi", "Bia"],
        places: [p1],
        meetup: null,
        reminders: [
          {
            id: "rem-3",
            author: "Bia",
            text: "Levar canga se formos pro parque",
            time: "Ontem",
            done: false,
          },
        ],
        chat: [
          {
            id: "c-4",
            author: "Bia",
            text: "Domingo de tarde faz sol?",
            time: "Ontem",
            mine: false,
          },
        ],
      },
      {
        id: "demo-group-3",
        name: "Clube do Livro · Asa Norte",
        description: "Um capítulo por semana, café filtrado e conversa sem pressa.",
        coverKey: "cafe-leitura",
        customCoverDataUrl: null,
        iconKey: "book",
        members: ["Igor", "Mari", "Caio", "Bia"],
        places: [
          {
            id: "pl-cafe",
            nickname: "Café da 204 Norte",
            locationInput: "https://maps.google.com/?q=CLN+204+Brasilia",
            isLink: true,
          },
        ],
        meetup: {
          id: "mt-book",
          title: "Discussão — Duna (Parte II)",
          placeId: "pl-cafe",
          dateIso: addDaysIso(5),
          time: "17:30",
          eventNotificationsEnabled: true,
          members: [
            { name: "Igor", rsvp: "going" },
            { name: "Mari", rsvp: "going" },
            { name: "Caio", rsvp: "maybe" },
            { name: "Bia", rsvp: "going" },
          ],
          poll: null,
        },
        reminders: [
          {
            id: "rem-4",
            author: "Mari",
            text: "Trazer a passagem favorita marcada",
            time: "Ontem",
            done: false,
          },
        ],
        chat: [
          {
            id: "c-5",
            author: "Mari",
            text: "Reservei a mesa grande perto da janela!",
            time: "Ontem",
            mine: false,
          },
        ],
      },
    ],
    notifications: [
      {
        id: "n-1",
        kind: "poll",
        title: "Votação aberta em Jogatina de Sábado",
        body: "Gabi propôs votar troca de lugar (prazo: Hoje às 21:00).",
        time: "18:24",
        unread: true,
        groupId: gId,
      },
      {
        id: "n-2",
        kind: "reminder",
        title: "Novo lembrete do grupo",
        body: "Léo: Tragam refrigerante e gelo!",
        time: "18:10",
        unread: true,
        groupId: gId,
      },
      {
        id: "n-3",
        kind: "event",
        title: "Encontro criado — todos notificados",
        body: `Commander + Catan marcado para ${formatDatePt(satIso)} às 19:00.`,
        time: "18:00",
        unread: false,
        groupId: gId,
      },
    ],
  };
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function clear(node: HTMLElement): void {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function initPrototype(): void {
  const rootRaw = document.getElementById("proto-root");
  const mountRaw = document.getElementById("proto-app-mount");
  if (!rootRaw || !mountRaw) return;
  const root: HTMLElement = rootRaw;
  const mount: HTMLElement = mountRaw;

  let state: ProtoState = (() => {
    const params = new URLSearchParams(window.location.search);
    const qId = params.get("identidade") as IdentityKey | null;
    const id: IdentityKey = qId && IDENTITIES.some((i) => i.key === qId) ? qId : "mel-petroleo";
    const qVp = params.get("vp");
    const vp: ViewportMode =
      qVp === "desktop" ? "desktop" : qVp === "320" ? "mobile-320" : "mobile";
    const qTela = params.get("tela");

    if (
      qTela === "demo" ||
      qTela === "lembretes" ||
      qTela === "chat" ||
      qTela === "criar-encontro"
    ) {
      const d = createDemoState(id, vp);
      if (qTela === "lembretes") d.groupTab = "reminders";
      if (qTela === "chat") d.groupTab = "chat";
      if (qTela === "criar-encontro") {
        d.screen = "create-meetup";
        d.createMeetupStep = 2;
      }
      return d;
    }

    if (qTela === "login") {
      return createInitialState(id, vp);
    }

    if (qTela === "home-vazia") {
      const fresh = createInitialState(id, vp);
      fresh.user = { name: "Igor", email: "igor@favo.app", provider: "google" };
      fresh.screen = "home";
      return fresh;
    }

    if (qTela === "criar-grupo") {
      const fresh = createInitialState(id, vp);
      fresh.user = { name: "Igor", email: "igor@favo.app", provider: "google" };
      fresh.screen = "create-group";
      const step = Number(params.get("passo") || "1");
      if (step === 1 || step === 2 || step === 3 || step === 4) fresh.createGroupStep = step;
      return fresh;
    }

    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ProtoState;
        if (qId && IDENTITIES.some((i) => i.key === qId)) parsed.identity = qId;
        if (qVp === "desktop" || qVp === "mobile" || qVp === "320") {
          parsed.viewport = qVp === "320" ? "mobile-320" : qVp;
        }
        return parsed;
      }
    } catch {}

    return createInitialState(id, vp);
  })();

  // Rascunhos dos wizards
  let draftGroupName = "";
  let draftGroupDesc = "";
  let draftCover: CoverKey = "colmeia-mel";
  let draftCustomCover: string | null = null;
  let draftIcon: GroupIconKey = "cards";
  let draftMembers: string[] = ["Gabi", "Léo"];
  let draftPlaces: ProtoPlace[] = [];

  let draftMeetupTitle = "";
  let draftMeetupPlaceId = "";
  let draftMeetupDate = addDaysIso(2);
  let draftMeetupTime = "19:00";
  let showInlineNewPlace = false;

  let toastTimer: number | null = null;
  let lastRouteKey = "";
  let scrollToBottomNext = false;
  let scrollAbort: AbortController | null = null;

  function persist(): void {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function routeKey(): string {
    return `${state.screen}:${state.groupTab}:${state.createGroupStep}:${state.createMeetupStep}:${state.activeGroupId ?? ""}`;
  }

  function pushNotification(
    kind: ProtoNotification["kind"],
    title: string,
    body: string,
    groupId?: string,
  ): void {
    state.notifications.unshift({
      id: uid("notif"),
      kind,
      title,
      body,
      time: nowTime(),
      unread: true,
      groupId,
    });
    state.toast = `${title} — ${body}`;
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      state.toast = null;
      toastTimer = null;
      const b = mount.querySelector(".ios-push-banner");
      if (b) b.remove();
    }, 4500);
  }

  function updatePhoneScale(): void {
    const sizer = document.getElementById("device-sizer");
    const chassis = document.getElementById("device-chassis");
    if (!sizer || !chassis) return;
    if (state.viewport === "desktop" || window.innerWidth <= 520) {
      chassis.style.removeProperty("--phone-scale");
      sizer.style.removeProperty("height");
      return;
    }
    const naturalH = state.viewport === "mobile-320" ? 700 : 868;
    const barH = root.querySelector(".studio-bar")?.getBoundingClientRect().height ?? 56;
    const availH = Math.max(460, window.innerHeight - barH - 26);
    const scale = Math.min(1, availH / naturalH);
    chassis.style.setProperty("--phone-scale", scale.toFixed(4));
    sizer.style.height = `${Math.ceil(naturalH * scale)}px`;
  }

  function syncIosChrome(tone: "surface" | "bg"): void {
    const sb = document.getElementById("ios-statusbar");
    const hi = document.getElementById("ios-home-indicator");
    const clk = document.getElementById("ios-clock");
    if (sb) sb.dataset.tone = tone;
    if (hi) hi.dataset.tone = tone;
    if (clk) clk.textContent = nowTime();
  }

  document.getElementById("ios-statusbar")?.addEventListener("click", () => {
    mount.querySelector<HTMLElement>(".mobile-body")?.scrollTo({ top: 0, behavior: "smooth" });
  });

  function enhanceMobileScroll(body: HTMLElement): void {
    scrollAbort?.abort();
    scrollAbort = new AbortController();
    const { signal } = scrollAbort;

    const thumb = el("div", "ios-scroll-thumb");
    thumb.setAttribute("aria-hidden", "true");
    mount.append(thumb);

    let hideTimer: number | null = null;
    const syncThumb = (show: boolean): void => {
      const sh = body.scrollHeight;
      const ch = body.clientHeight;
      if (sh <= ch + 4) {
        thumb.dataset.visible = "false";
        return;
      }
      const trackTop = body.offsetTop + 6;
      const trackH = Math.max(40, ch - 12);
      const thumbH = Math.max(28, (ch / sh) * trackH);
      const maxScroll = sh - ch;
      const ratio = maxScroll > 0 ? body.scrollTop / maxScroll : 0;
      const top = trackTop + ratio * (trackH - thumbH);
      thumb.style.height = `${Math.round(thumbH)}px`;
      thumb.style.transform = `translateY(${Math.round(top)}px)`;
      if (show) {
        thumb.dataset.visible = "true";
        if (hideTimer !== null) window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(() => {
          thumb.dataset.visible = "false";
        }, 650);
      }
    };

    body.addEventListener("scroll", () => syncThumb(true), { passive: true });
    requestAnimationFrame(() => syncThumb(false));

    // Simulação de toque (arrastar para rolar com inércia usando o mouse no simulador)
    if (state.viewport === "desktop") return;
    let down = false;
    let dragged = false;
    let startY = 0;
    let startScroll = 0;
    let lastY = 0;
    let lastTs = 0;
    let velocity = 0;
    let rafId = 0;

    body.addEventListener("pointerdown", (ev) => {
      if (ev.pointerType !== "mouse" || ev.button !== 0) return;
      const target = ev.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, option")) return;
      if (rafId) cancelAnimationFrame(rafId);
      down = true;
      dragged = false;
      startY = ev.clientY;
      lastY = ev.clientY;
      lastTs = performance.now();
      startScroll = body.scrollTop;
      velocity = 0;
    });

    const onMove = (ev: PointerEvent): void => {
      if (!down) return;
      const dy = ev.clientY - startY;
      if (!dragged && Math.abs(dy) > 6) {
        dragged = true;
        body.dataset.dragging = "true";
      }
      if (!dragged) return;
      const now = performance.now();
      const dt = Math.max(8, now - lastTs);
      velocity = (lastY - ev.clientY) / dt;
      lastY = ev.clientY;
      lastTs = now;
      body.scrollTop = startScroll - dy;
    };

    const onUp = (): void => {
      if (!down) return;
      down = false;
      delete body.dataset.dragging;
      if (!dragged) return;
      const suppressClick = (e: MouseEvent): void => {
        e.preventDefault();
        e.stopPropagation();
      };
      body.addEventListener("click", suppressClick, { capture: true, once: true });
      window.setTimeout(
        () => body.removeEventListener("click", suppressClick, { capture: true }),
        60,
      );

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      let v = Math.max(-2.2, Math.min(2.2, velocity)) * 16;
      const step = (): void => {
        if (Math.abs(v) < 0.35) return;
        body.scrollTop += v;
        v *= 0.92;
        rafId = requestAnimationFrame(step);
      };
      rafId = requestAnimationFrame(step);
    };

    window.addEventListener("pointermove", onMove, { signal });
    window.addEventListener("pointerup", onUp, { signal });
  }

  function activeGroup(): ProtoGroup | null {
    return state.groups.find((g) => g.id === state.activeGroupId) ?? null;
  }

  function syncStudioChrome(): void {
    root.dataset.identity = state.identity;
    root.dataset.viewport = state.viewport;
    for (const btn of root.querySelectorAll<HTMLButtonElement>("[data-set-identity]")) {
      btn.setAttribute("aria-pressed", String(btn.dataset.setIdentity === state.identity));
    }
    document
      .getElementById("btn-vp-mobile")
      ?.setAttribute("aria-pressed", String(state.viewport === "mobile"));
    document
      .getElementById("btn-vp-mobile-320")
      ?.setAttribute("aria-pressed", String(state.viewport === "mobile-320"));
    document
      .getElementById("btn-vp-desktop")
      ?.setAttribute("aria-pressed", String(state.viewport === "desktop"));
  }

  function renderMobileTopBar(titleOverride?: string, backAction?: () => void): HTMLElement {
    const bar = el("header", "mobile-topbar");

    if (backAction) {
      const backBtn = el("button", "p-btn p-btn-secondary p-btn-sm", "← Voltar");
      backBtn.type = "button";
      backBtn.addEventListener("click", backAction);
      bar.append(backBtn, el("strong", "", titleOverride ?? "Favo"));
    } else {
      const brandBtn = el("button", "brand-btn");
      brandBtn.type = "button";
      brandBtn.append(createGroupIconSvg("hive", 24), el("span", "", titleOverride ?? "Favo"));
      brandBtn.addEventListener("click", () => {
        state.screen = "home";
        state.notifOpen = false;
        render();
      });
      bar.append(brandBtn);
    }

    const unreadCount = state.notifications.filter((n) => n.unread).length;
    const bellBtn = el("button", "icon-circle-btn");
    bellBtn.type = "button";
    bellBtn.setAttribute("aria-label", `Notificações (${unreadCount} não lidas)`);
    bellBtn.setAttribute("aria-expanded", String(state.notifOpen));
    const badge = el("span", "notif-badge", String(unreadCount));
    badge.dataset.count = String(unreadCount);
    bellBtn.append(el("span", "", "🔔"), badge);
    bellBtn.addEventListener("click", () => {
      state.notifOpen = !state.notifOpen;
      render();
    });
    bar.append(bellBtn);
    return bar;
  }

  function appendNotificationItems(container: HTMLElement, limit?: number): void {
    const items = limit ? state.notifications.slice(0, limit) : state.notifications;
    if (items.length === 0) {
      container.append(el("p", "muted", "Nenhuma notificação ainda."));
      return;
    }
    for (const n of items) {
      const item = el("div", "notif-item");
      item.dataset.unread = String(n.unread);
      const info = el("div");
      info.append(el("strong", "", n.title), el("p", "muted", n.body));
      const right = el("div", "stack-sm");
      right.style.alignItems = "flex-end";
      right.append(el("small", "muted", n.time));
      if (n.groupId) {
        const go = el("button", "p-btn p-btn-secondary p-btn-sm", "Abrir");
        go.type = "button";
        go.addEventListener("click", () => {
          n.unread = false;
          state.activeGroupId = n.groupId ?? null;
          state.screen = "group";
          state.notifOpen = false;
          render();
        });
        right.append(go);
      }
      item.append(info, right);
      container.append(item);
    }
  }

  function renderNotificationSheet(): HTMLElement | null {
    if (!state.notifOpen) return null;
    const backdrop = el("div", "ios-sheet-backdrop");
    backdrop.addEventListener("click", (ev) => {
      if (ev.target === backdrop) {
        state.notifOpen = false;
        render();
      }
    });

    const sheet = el("section", "notif-sheet");
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label", "Notificações");
    sheet.append(el("div", "sheet-handle"));

    const head = el("div", "row-between");
    head.append(el("strong", "", "Notificações"));
    const actions = el("div", "chip-row");
    const readAll = el("button", "p-btn p-btn-secondary p-btn-sm", "Limpar");
    readAll.type = "button";
    readAll.addEventListener("click", () => {
      for (const n of state.notifications) n.unread = false;
      render();
    });
    const close = el("button", "p-btn p-btn-secondary p-btn-sm", "Fechar");
    close.type = "button";
    close.addEventListener("click", () => {
      state.notifOpen = false;
      render();
    });
    actions.append(readAll, close);
    head.append(actions);
    sheet.append(head);
    appendNotificationItems(sheet, 6);
    backdrop.append(sheet);
    return backdrop;
  }

  function renderPushBanner(): HTMLElement | null {
    if (!state.toast) return null;
    const b = el("div", "ios-push-banner");
    b.setAttribute("role", "status");
    const left = el("div", "chip-row");
    left.style.flexWrap = "nowrap";
    left.append(createGroupIconSvg("hive", 22), el("span", "", state.toast));
    const ok = el("button", "p-btn p-btn-secondary p-btn-sm", "Ok");
    ok.type = "button";
    ok.addEventListener("click", () => {
      state.toast = null;
      render();
    });
    b.append(left, ok);
    return b;
  }

  function renderBottomNav(): HTMLElement {
    const nav = el("nav", "bottom-nav");
    nav.setAttribute("aria-label", "Navegação principal");
    const unreadCount = state.notifications.filter((n) => n.unread).length;

    const tabs: Array<{ key: Screen; icon: string; label: string; isCta?: boolean }> = [
      { key: "home", icon: "🍯", label: "Grupos" },
      { key: "search", icon: "🔍", label: "Buscar" },
      {
        key: "notifications",
        icon: "🔔",
        label: unreadCount > 0 ? `Avisos (${unreadCount})` : "Avisos",
      },
      { key: "create-group", icon: "＋", label: "Criar", isCta: true },
    ];

    for (const tab of tabs) {
      const btn = el("button", tab.isCta ? "bottom-nav-btn bottom-nav-cta" : "bottom-nav-btn");
      btn.type = "button";
      if (state.screen === tab.key) btn.setAttribute("aria-current", "page");
      btn.append(el("span", "", tab.icon), el("span", "", tab.label));
      btn.addEventListener("click", () => {
        state.notifOpen = false;
        if (tab.key === "create-group") {
          draftGroupName = "";
          draftGroupDesc = "";
          draftCover = "colmeia-mel";
          draftCustomCover = null;
          draftIcon = "cards";
          draftMembers = ["Gabi", "Léo"];
          draftPlaces = [];
          state.createGroupStep = 1;
        }
        state.screen = tab.key;
        render();
      });
      nav.append(btn);
    }
    return nav;
  }

  // TELA 1: LOGIN MOBILE-FIRST (GOOGLE SSO + CRIAR CONTA NA ZONA DO POLEGAR)
  function renderLoginScreen(): HTMLElement {
    const idMeta = IDENTITIES.find((i) => i.key === state.identity) ?? IDENTITIES[0];
    const body = el("div", "mobile-body");
    body.style.justifyContent = "space-between";

    const hero = el("div", "p-card-soft stack-sm");
    hero.style.background = "var(--p-honey-soft)";
    hero.style.borderColor = "var(--p-honey)";
    const brandRow = el("div", "row-between");
    const logo = el("div", "chip-row");
    logo.append(createGroupIconSvg("hive", 30), el("strong", "", "Favo"));
    brandRow.append(logo, el("span", "p-badge p-badge-accent", idMeta.name));
    hero.append(
      brandRow,
      el("h1", "", "Encontros com amigos sem perder o lugar nem o horário."),
      el(
        "p",
        "muted",
        "Grupos, lugares com apelido e mapa, votação com prazo e lembretes separados do chat.",
      ),
    );

    const card = el("div", "p-card stack-sm");
    card.append(el("h2", "", state.authMode === "login" ? "Entrar no Favo" : "Criar conta"));

    const googleBtn = el("button", "p-btn p-btn-google");
    googleBtn.type = "button";
    googleBtn.append(createGoogleIconSvg(), el("span", "", "Continuar com Google"));
    googleBtn.addEventListener("click", () => {
      state.user = { name: "Igor", email: "igor@gmail.com", provider: "google" };
      state.screen = "home";
      pushNotification(
        "group",
        "Bem-vindo ao Favo!",
        "Crie seu primeiro grupo ou procure um grupo aberto.",
      );
      render();
    });
    card.append(googleBtn);

    const sep = el("p", "muted", "ou com e-mail");
    sep.style.textAlign = "center";
    card.append(sep);

    const form = el("form", "stack-sm");
    if (state.authMode === "signup") {
      const fName = el("div", "p-field");
      const l = el("label", "", "Seu nome");
      l.htmlFor = "m-auth-name";
      const i = el("input");
      i.id = "m-auth-name";
      i.name = "name";
      i.required = true;
      i.placeholder = "Ex.: Igor";
      fName.append(l, i);
      form.append(fName);
    }

    const fEmail = el("div", "p-field");
    const lE = el("label", "", "E-mail");
    lE.htmlFor = "m-auth-email";
    const iE = el("input");
    iE.id = "m-auth-email";
    iE.name = "email";
    iE.type = "email";
    iE.required = true;
    iE.placeholder = "voce@exemplo.com";
    fEmail.append(lE, iE);

    const fPass = el("div", "p-field");
    const lP = el("label", "", "Senha");
    lP.htmlFor = "m-auth-pass";
    const iP = el("input");
    iP.id = "m-auth-pass";
    iP.name = "password";
    iP.type = "password";
    iP.required = true;
    iP.minLength = 6;
    iP.placeholder = "••••••••";
    fPass.append(lP, iP);

    const sub = el(
      "button",
      "p-btn p-btn-primary p-btn-block",
      state.authMode === "login" ? "Entrar com e-mail" : "Criar conta",
    );
    sub.type = "submit";
    form.append(fEmail, fPass, sub);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(form);
      const email = String(fd.get("email") ?? "igor@favo.app").trim();
      const name = String(fd.get("name") ?? "").trim() || email.split("@")[0] || "Igor";
      state.user = { name, email, provider: "email" };
      state.screen = "home";
      pushNotification(
        "group",
        state.authMode === "signup" ? "Conta criada!" : "Você entrou no Favo",
        "Comece criando seu primeiro grupo.",
      );
      render();
    });
    card.append(form);

    const toggle = el(
      "button",
      "p-btn p-btn-secondary p-btn-block p-btn-sm",
      state.authMode === "login" ? "Não tem conta? Criar conta" : "Já tem conta? Entrar",
    );
    toggle.type = "button";
    toggle.addEventListener("click", () => {
      state.authMode = state.authMode === "login" ? "signup" : "login";
      render();
    });
    card.append(toggle);

    body.append(hero, card);
    return body;
  }

  // TELA 2: HOME (MEUS GRUPOS + BUSCA RÁPIDA + ESTADO VAZIO)
  function renderHomeBody(): HTMLElement {
    const body = el("div", "mobile-body");

    // Busca rápida no topo
    const searchInput = el("input", "p-input");
    searchInput.type = "search";
    searchInput.id = "mobile-home-search";
    searchInput.value = state.searchQuery;
    searchInput.placeholder = "🔍 Procurar um grupo...";
    searchInput.setAttribute("aria-label", "Procurar um grupo");
    searchInput.addEventListener("input", () => {
      state.searchQuery = searchInput.value;
      render();
      const ref = document.getElementById("mobile-home-search") as HTMLInputElement | null;
      if (ref) {
        ref.focus();
        ref.setSelectionRange(ref.value.length, ref.value.length);
      }
    });
    body.append(searchInput);

    const q = state.searchQuery.trim().toLowerCase();

    if (state.groups.length === 0) {
      const empty = el("section", "empty-box");
      empty.append(
        createGroupIconSvg("hive", 44),
        el("h1", "", "Nenhum grupo ainda"),
        el(
          "p",
          "muted",
          "Crie seu primeiro grupo com seus amigos e salve os lugares onde vocês se encontram.",
        ),
      );
      const createBtn = el(
        "button",
        "p-btn p-btn-primary p-btn-block",
        "+ Criar meu primeiro grupo",
      );
      createBtn.type = "button";
      createBtn.addEventListener("click", () => {
        state.createGroupStep = 1;
        state.screen = "create-group";
        render();
      });
      const demoBtn = el(
        "button",
        "p-btn p-btn-secondary p-btn-block p-btn-sm",
        "Ver cenário com exemplos",
      );
      demoBtn.type = "button";
      demoBtn.addEventListener("click", () => {
        state = createDemoState(state.identity, state.viewport);
        state.screen = "home";
        render();
      });
      empty.append(createBtn, demoBtn);
      body.append(empty);
    } else {
      body.append(el("h1", "", "Meus grupos"));
      const list = el("div", "cards-adaptive stack-sm");
      const filtered = state.groups.filter(
        (g) => !q || g.name.toLowerCase().includes(q) || g.description.toLowerCase().includes(q),
      );

      for (const grp of filtered) {
        const card = el("article", "p-card group-hero-mobile");
        const cov = el("div", "group-cover-banner");
        cov.style.height = "74px";
        if (grp.customCoverDataUrl) {
          const img = el("img");
          img.src = grp.customCoverDataUrl;
          img.alt = grp.name;
          cov.append(img);
        } else {
          cov.append(createCoverSvg(grp.coverKey, 74));
        }

        const inner = el("div", "group-hero-inner stack-sm");
        const top = el("div", "group-hero-top");
        const ic = el("div", "group-icon-badge");
        ic.style.width = "46px";
        ic.style.height = "46px";
        ic.append(createGroupIconSvg(grp.iconKey, 24));
        top.append(
          ic,
          el(
            "span",
            grp.meetup ? "p-badge p-badge-success" : "p-badge",
            grp.meetup
              ? `${formatDatePt(grp.meetup.dateIso)} · ${grp.meetup.time}`
              : "Sem encontro",
          ),
        );

        const openBtn = el("button", "p-btn p-btn-accent p-btn-sm p-btn-block", "Abrir grupo");
        openBtn.type = "button";
        openBtn.addEventListener("click", () => {
          state.activeGroupId = grp.id;
          state.groupTab = "meetup";
          state.screen = "group";
          render();
        });

        inner.append(
          top,
          el("h2", "", grp.name),
          el(
            "p",
            "muted",
            grp.description || `${grp.members.length} pessoas · ${grp.places.length} lugar(es)`,
          ),
          openBtn,
        );
        card.append(cov, inner);
        list.append(card);
      }
      body.append(list);
    }

    if (q) {
      appendDiscoverableGroups(body, q);
    }
    return body;
  }

  function appendDiscoverableGroups(container: HTMLElement, q: string): void {
    const matches = DISCOVERABLE_GROUPS.filter(
      (dg) =>
        !state.groups.some((g) => g.name === dg.name) &&
        (!q || dg.name.toLowerCase().includes(q) || dg.description.toLowerCase().includes(q)),
    );
    container.append(el("h2", "", "Procurar grupos abertos"));
    if (matches.length === 0) {
      container.append(el("p", "muted", "Nenhum grupo aberto encontrado para essa busca."));
      return;
    }
    const list = el("div", "cards-adaptive stack-sm");
    for (const dg of matches) {
      const card = el("article", "p-card-soft stack-sm");
      const head = el("div", "chip-row");
      head.append(createGroupIconSvg(dg.iconKey, 22), el("strong", "", dg.name));
      const join = el("button", "p-btn p-btn-secondary p-btn-sm p-btn-block", "Entrar no grupo");
      join.type = "button";
      join.addEventListener("click", () => {
        const created: ProtoGroup = {
          id: uid("grp"),
          name: dg.name,
          description: dg.description,
          coverKey: dg.coverKey,
          customCoverDataUrl: null,
          iconKey: dg.iconKey,
          members: [state.user?.name ?? "Igor", ...dg.members],
          places: [...dg.places],
          meetup: null,
          reminders: [],
          chat: [
            {
              id: uid("m"),
              author: dg.members[0] ?? "Amigo",
              text: "Bem-vindo!",
              time: nowTime(),
              mine: false,
            },
          ],
        };
        state.groups.unshift(created);
        state.activeGroupId = created.id;
        state.groupTab = "meetup";
        state.screen = "group";
        pushNotification(
          "group",
          `Você entrou em ${created.name}`,
          "Agora você pode marcar e votar encontros.",
          created.id,
        );
        render();
      });
      card.append(head, el("p", "muted", dg.description), join);
      list.append(card);
    }
    container.append(list);
  }

  // TELA DE BUSCA DEDICADA (ABA INFERIOR "BUSCAR")
  function renderSearchBody(): HTMLElement {
    const body = el("div", "mobile-body");
    body.append(el("h1", "", "Procurar um grupo"));
    const input = el("input", "p-input");
    input.type = "search";
    input.id = "mobile-search-tab";
    input.value = state.searchQuery;
    input.placeholder = "Digite nome ou tema (Magic, Livro, Cinema...)";
    input.addEventListener("input", () => {
      state.searchQuery = input.value;
      render();
      const ref = document.getElementById("mobile-search-tab") as HTMLInputElement | null;
      if (ref) {
        ref.focus();
        ref.setSelectionRange(ref.value.length, ref.value.length);
      }
    });
    body.append(input);
    appendDiscoverableGroups(body, state.searchQuery.trim().toLowerCase());
    return body;
  }

  // TELA DE NOTIFICAÇÕES DEDICADA (ABA INFERIOR "AVISOS")
  function renderNotificationsBody(): HTMLElement {
    const body = el("div", "mobile-body");
    const head = el("div", "row-between");
    head.append(el("h1", "", "Notificações"));
    const clearBtn = el("button", "p-btn p-btn-secondary p-btn-sm", "Marcar lidas");
    clearBtn.type = "button";
    clearBtn.addEventListener("click", () => {
      for (const n of state.notifications) n.unread = false;
      render();
    });
    head.append(clearBtn);
    body.append(head);
    appendNotificationItems(body);
    return body;
  }

  // TELA 3: CRIAR GRUPO — WIZARD MOBILE EM 4 PASSOS CURTOS
  function renderCreateGroupWizard(): { body: HTMLElement; footer: HTMLElement } {
    const body = el("div", "mobile-body");
    const step = state.createGroupStep;
    const stepTitles: Record<1 | 2 | 3 | 4, string> = {
      1: "Nome e descrição",
      2: "Capa e ícone do grupo",
      3: "Escolher pessoas",
      4: "Lugares conhecidos",
    };

    const prog = el("div", "wizard-progress");
    const progRow = el("div", "row-between");
    progRow.append(el("strong", "", `Passo ${step} de 4`), el("span", "muted", stepTitles[step]));
    const track = el("div", "wizard-track");
    const fill = el("div", "wizard-fill");
    fill.style.width = `${step * 25}%`;
    track.append(fill);
    prog.append(progRow, track);
    body.append(prog);

    if (step === 1) {
      const card = el("section", "p-card stack-sm");
      card.append(el("h1", "", "Como vai se chamar seu grupo?"));
      const fName = el("div", "p-field");
      const lN = el("label", "", "Nome do grupo");
      lN.htmlFor = "w-g-name";
      const iN = el("input");
      iN.id = "w-g-name";
      iN.value = draftGroupName;
      iN.placeholder = "Ex.: Magic de Sexta, Turma do Bar";
      iN.addEventListener("input", () => {
        draftGroupName = iN.value;
      });
      fName.append(lN, iN);

      const fDesc = el("div", "p-field");
      const lD = el("label", "", "Descrição curta");
      lD.htmlFor = "w-g-desc";
      const iD = el("textarea");
      iD.id = "w-g-desc";
      iD.value = draftGroupDesc;
      iD.placeholder = "O que vocês costumam fazer juntos?";
      iD.addEventListener("input", () => {
        draftGroupDesc = iD.value;
      });
      fDesc.append(lD, iD);
      card.append(fName, fDesc);
      body.append(card);
    } else if (step === 2) {
      // Preview ao vivo do cartão do grupo
      const preview = el("div", "p-card group-hero-mobile");
      const banner = el("div", "group-cover-banner");
      banner.style.height = "84px";
      if (draftCustomCover) {
        const img = el("img");
        img.src = draftCustomCover;
        img.alt = "Prévia da capa";
        banner.append(img);
      } else {
        banner.append(createCoverSvg(draftCover, 84));
      }
      const prevInner = el("div", "group-hero-inner");
      const prevTop = el("div", "group-hero-top");
      const badge = el("div", "group-icon-badge");
      badge.append(createGroupIconSvg(draftIcon, 26));
      prevTop.append(badge, el("span", "p-badge", "Prévia"));
      prevInner.append(prevTop, el("strong", "", draftGroupName.trim() || "Seu novo grupo"));
      preview.append(banner, prevInner);
      body.append(preview);

      const card = el("section", "p-card stack-sm");
      card.append(el("h2", "", "Escolha uma capa"));
      const covGrid = el("div", "cover-picker-grid");
      for (const cov of GROUP_COVERS) {
        const btn = el("button", "cover-option");
        btn.type = "button";
        btn.setAttribute("aria-pressed", String(!draftCustomCover && draftCover === cov.key));
        btn.append(createCoverSvg(cov.key, 52), el("span", "", cov.label));
        btn.addEventListener("click", () => {
          draftCover = cov.key;
          draftCustomCover = null;
          render();
        });
        covGrid.append(btn);
      }

      const fileField = el("div", "p-field");
      const lF = el("label", "", "Ou selecione uma foto do celular");
      lF.htmlFor = "w-g-file";
      const iF = el("input");
      iF.id = "w-g-file";
      iF.type = "file";
      iF.accept = "image/*";
      iF.addEventListener("change", () => {
        const f = iF.files?.[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          if (typeof r.result === "string") {
            draftCustomCover = r.result;
            render();
          }
        };
        r.readAsDataURL(f);
      });
      fileField.append(lF, iF);

      const icGrid = el("div", "icon-picker-grid");
      for (const ic of GROUP_ICONS) {
        const btn = el("button", "icon-option");
        btn.type = "button";
        btn.setAttribute("aria-pressed", String(draftIcon === ic.key));
        btn.append(createGroupIconSvg(ic.key, 22), el("span", "", ic.label));
        btn.addEventListener("click", () => {
          draftIcon = ic.key;
          render();
        });
        icGrid.append(btn);
      }

      card.append(covGrid, fileField, el("h2", "", "Ícone pré-definido"), icGrid);
      body.append(card);
    } else if (step === 3) {
      const card = el("section", "p-card stack-sm");
      card.append(
        el("h1", "", "Quem vai entrar no grupo?"),
        el("p", "muted", "Toque nos amigos para adicionar ou digite um nome novo."),
      );
      const chips = el("div", "chip-row");
      for (const fr of SUGGESTED_FRIENDS) {
        const on = draftMembers.includes(fr);
        const btn = el("button", "p-chip", on ? `✓ ${fr}` : `+ ${fr}`);
        btn.type = "button";
        btn.setAttribute("aria-pressed", String(on));
        btn.addEventListener("click", () => {
          draftMembers = on ? draftMembers.filter((m) => m !== fr) : [...draftMembers, fr];
          render();
        });
        chips.append(btn);
      }
      const addRow = el("div", "row-between");
      const inp = el("input", "p-input");
      inp.placeholder = "Adicionar outra pessoa...";
      inp.style.flex = "1";
      const addBtn = el("button", "p-btn p-btn-secondary p-btn-sm", "+ Add");
      addBtn.type = "button";
      addBtn.addEventListener("click", () => {
        const val = inp.value.trim();
        if (!val || draftMembers.includes(val)) return;
        draftMembers = [...draftMembers, val];
        render();
      });
      addRow.append(inp, addBtn);
      card.append(
        chips,
        addRow,
        el(
          "small",
          "muted",
          `No grupo: ${[state.user?.name ?? "Igor", ...draftMembers].join(", ")}`,
        ),
      );
      body.append(card);
    } else {
      const card = el("section", "p-card stack-sm");
      card.append(
        el("h1", "", "Lugares que vocês frequentam"),
        el(
          "p",
          "muted",
          "Dê um apelido para cada lugar e coloque texto livre ou link do Google Maps (para abrir no Maps/Waze).",
        ),
      );
      const iNick = el("input", "p-input");
      iNick.placeholder = "Apelido (ex.: Bar do Drink Bom, Casa do Léo)";
      const iLoc = el("input", "p-input");
      iLoc.placeholder = "Texto ou link do Google Maps (opcional)";
      const addBtn = el(
        "button",
        "p-btn p-btn-accent p-btn-sm p-btn-block",
        "+ Salvar lugar na lista",
      );
      addBtn.type = "button";
      addBtn.addEventListener("click", () => {
        const nick = iNick.value.trim();
        if (!nick) return;
        const loc = iLoc.value.trim();
        draftPlaces = [
          ...draftPlaces,
          { id: uid("pl"), nickname: nick, locationInput: loc, isLink: isMapsUrl(loc) },
        ];
        render();
      });
      card.append(iNick, iLoc, addBtn);

      if (draftPlaces.length > 0) {
        for (const pl of draftPlaces) {
          const item = el("div", "notif-item");
          const info = el("div");
          info.append(
            el("strong", "", pl.nickname),
            el("p", "muted", pl.locationInput || "Só apelido"),
          );
          const rm = el("button", "p-btn p-btn-secondary p-btn-sm", "×");
          rm.type = "button";
          rm.setAttribute("aria-label", `Remover ${pl.nickname}`);
          rm.addEventListener("click", () => {
            draftPlaces = draftPlaces.filter((x) => x.id !== pl.id);
            render();
          });
          item.append(info, rm);
          card.append(item);
        }
      } else {
        const sample = el(
          "button",
          "p-btn p-btn-secondary p-btn-sm p-btn-block",
          "Preencher 2 lugares de exemplo",
        );
        sample.type = "button";
        sample.addEventListener("click", () => {
          draftPlaces = [
            {
              id: uid("pl"),
              nickname: "Bar do Drink Bom",
              locationInput: "https://maps.google.com/?q=-15.821,-47.901",
              isLink: true,
            },
            {
              id: uid("pl"),
              nickname: "Casa do Léo",
              locationInput: "SQN 308 Bloco A — interfone 402",
              isLink: false,
            },
          ];
          render();
        });
        card.append(sample);
      }
      body.append(card);
    }

    const footer = el("div", "sticky-footer-bar");
    const prevBtn = el("button", "p-btn p-btn-secondary", step === 1 ? "Cancelar" : "← Voltar");
    prevBtn.type = "button";
    prevBtn.addEventListener("click", () => {
      if (step === 1) state.screen = "home";
      else state.createGroupStep = (step - 1) as 1 | 2 | 3;
      render();
    });

    const nextBtn = el("button", "p-btn p-btn-primary", step === 4 ? "Criar grupo" : "Continuar →");
    nextBtn.type = "button";
    nextBtn.style.flex = "1";
    nextBtn.addEventListener("click", () => {
      if (step === 1 && !draftGroupName.trim()) {
        state.toast = "Digite um nome para o grupo antes de continuar.";
        render();
        return;
      }
      if (step < 4) {
        state.createGroupStep = (step + 1) as 2 | 3 | 4;
        render();
        return;
      }
      const myName = state.user?.name ?? "Igor";
      const created: ProtoGroup = {
        id: uid("grp"),
        name: draftGroupName.trim() || "Meu Grupo",
        description: draftGroupDesc.trim(),
        coverKey: draftCover,
        customCoverDataUrl: draftCustomCover,
        iconKey: draftIcon,
        members: Array.from(new Set([myName, ...draftMembers])),
        places: [...draftPlaces],
        meetup: null,
        reminders: [],
        chat: [],
      };
      state.groups.unshift(created);
      state.activeGroupId = created.id;
      state.groupTab = "meetup";
      state.screen = "group";
      pushNotification(
        "group",
        `Grupo "${created.name}" criado!`,
        "Agora você já pode marcar o primeiro encontro.",
        created.id,
      );
      render();
    });

    footer.append(prevBtn, nextBtn);
    return { body, footer };
  }

  // TELA 4: CRIAR ENCONTRO — WIZARD MOBILE EM 2 PASSOS (1. LUGAR | 2. PICKERS DIA E HORA)
  function renderCreateMeetupWizard(group: ProtoGroup): { body: HTMLElement; footer: HTMLElement } {
    const body = el("div", "mobile-body");
    const step = state.createMeetupStep;

    const prog = el("div", "wizard-progress");
    const row = el("div", "row-between");
    row.append(
      el("strong", "", `Passo ${step} de 2`),
      el("span", "muted", step === 1 ? "Escolher lugar" : "Dia e horário"),
    );
    const track = el("div", "wizard-track");
    const fill = el("div", "wizard-fill");
    fill.style.width = step === 1 ? "50%" : "100%";
    track.append(fill);
    prog.append(row, track);
    body.append(prog);

    if (step === 1) {
      const card = el("section", "p-card stack-sm");
      card.append(el("h1", "", "Onde vai ser o encontro?"));
      const iTitle = el("input", "p-input");
      iTitle.value = draftMeetupTitle || `Encontro — ${group.name}`;
      iTitle.placeholder = "Nome do encontro";
      iTitle.addEventListener("input", () => {
        draftMeetupTitle = iTitle.value;
      });
      card.append(iTitle);

      if (!draftMeetupPlaceId && group.places[0]) draftMeetupPlaceId = group.places[0].id;

      if (group.places.length > 0) {
        for (const pl of group.places) {
          const btn = el("button", "place-pick-card");
          btn.type = "button";
          btn.setAttribute("aria-pressed", String(draftMeetupPlaceId === pl.id));
          btn.append(
            el("strong", "", pl.nickname),
            el("small", "muted", pl.locationInput || "Local salvo"),
          );
          btn.addEventListener("click", () => {
            draftMeetupPlaceId = pl.id;
            render();
          });
          card.append(btn);
        }
      } else {
        showInlineNewPlace = true;
      }

      const toggleNew = el(
        "button",
        "p-btn p-btn-secondary p-btn-sm p-btn-block",
        showInlineNewPlace ? "Fechar novo lugar" : "+ Adicionar um lugar novo",
      );
      toggleNew.type = "button";
      toggleNew.addEventListener("click", () => {
        showInlineNewPlace = !showInlineNewPlace;
        render();
      });
      card.append(toggleNew);

      if (showInlineNewPlace) {
        const box = el("div", "p-card-soft stack-sm");
        const nNick = el("input", "p-input");
        nNick.placeholder = "Apelido do lugar (ex.: Café 204)";
        const nLoc = el("input", "p-input");
        nLoc.placeholder = "Texto ou link do Google Maps";
        const add = el(
          "button",
          "p-btn p-btn-accent p-btn-sm p-btn-block",
          "Salvar e usar este lugar",
        );
        add.type = "button";
        add.addEventListener("click", () => {
          const nick = nNick.value.trim();
          if (!nick) return;
          const loc = nLoc.value.trim();
          const p: ProtoPlace = {
            id: uid("pl"),
            nickname: nick,
            locationInput: loc,
            isLink: isMapsUrl(loc),
          };
          group.places.push(p);
          draftMeetupPlaceId = p.id;
          showInlineNewPlace = false;
          render();
        });
        box.append(nNick, nLoc, add);
        card.append(box);
      }
      body.append(card);
    } else {
      const card = el("section", "p-card stack-sm");
      card.append(el("h1", "", "Qual dia e horário?"));

      const dayStrip = el("div", "day-strip");
      for (const [idx, label] of [
        [0, "Hoje"],
        [1, "Amanhã"],
        [2, formatDatePt(addDaysIso(2))],
        [3, formatDatePt(addDaysIso(3))],
        [4, formatDatePt(addDaysIso(4))],
        [5, formatDatePt(addDaysIso(5))],
      ] as const) {
        const iso = addDaysIso(idx);
        const btn = el("button", "p-chip", label);
        btn.type = "button";
        btn.setAttribute("aria-pressed", String(draftMeetupDate === iso));
        btn.addEventListener("click", () => {
          draftMeetupDate = iso;
          render();
        });
        dayStrip.append(btn);
      }

      const fDate = el("div", "p-field");
      const lDate = el("label", "", "Calendário");
      lDate.htmlFor = "m-cm-date";
      const iDate = el("input");
      iDate.id = "m-cm-date";
      iDate.type = "date";
      iDate.value = draftMeetupDate;
      iDate.addEventListener("change", () => {
        draftMeetupDate = iDate.value;
        render();
      });
      fDate.append(lDate, iDate);

      const timeGrid = el("div", "time-grid");
      for (const t of ["12:00", "16:00", "18:30", "19:00", "20:00", "21:30"]) {
        const btn = el("button", "p-chip", t);
        btn.type = "button";
        btn.setAttribute("aria-pressed", String(draftMeetupTime === t));
        btn.addEventListener("click", () => {
          draftMeetupTime = t;
          render();
        });
        timeGrid.append(btn);
      }

      const fTime = el("div", "p-field");
      const lTime = el("label", "", "Horário exato");
      lTime.htmlFor = "m-cm-time";
      const iTime = el("input");
      iTime.id = "m-cm-time";
      iTime.type = "time";
      iTime.value = draftMeetupTime;
      iTime.addEventListener("change", () => {
        draftMeetupTime = iTime.value;
        render();
      });
      fTime.append(lTime, iTime);

      const autoNotice = el(
        "div",
        "p-card-soft",
        `🔔 Notificação automática: todas as ${group.members.length} pessoas do grupo serão avisadas na hora.`,
      );
      card.append(
        el("strong", "", "Dia"),
        dayStrip,
        fDate,
        el("strong", "", "Horário"),
        timeGrid,
        fTime,
        autoNotice,
      );
      body.append(card);
    }

    const footer = el("div", "sticky-footer-bar");
    const prevBtn = el("button", "p-btn p-btn-secondary", step === 1 ? "Cancelar" : "← Lugar");
    prevBtn.type = "button";
    prevBtn.addEventListener("click", () => {
      if (step === 1) state.screen = "group";
      else state.createMeetupStep = 1;
      render();
    });

    const nextBtn = el(
      "button",
      "p-btn p-btn-primary",
      step === 1 ? "Dia e hora →" : "Criar e notificar",
    );
    nextBtn.type = "button";
    nextBtn.style.flex = "1";
    nextBtn.addEventListener("click", () => {
      if (step === 1) {
        if (!draftMeetupPlaceId) {
          state.toast = "Selecione ou adicione um lugar primeiro.";
          render();
          return;
        }
        state.createMeetupStep = 2;
        render();
        return;
      }
      const myName = state.user?.name ?? "Igor";
      const place = group.places.find((p) => p.id === draftMeetupPlaceId);
      group.meetup = {
        id: uid("mt"),
        title: (draftMeetupTitle || `Encontro — ${group.name}`).trim(),
        placeId: draftMeetupPlaceId,
        dateIso: draftMeetupDate,
        time: draftMeetupTime,
        eventNotificationsEnabled: true,
        members: group.members.map((m) => ({ name: m, rsvp: m === myName ? "going" : "pending" })),
        poll: null,
      };
      state.screen = "group";
      state.groupTab = "meetup";
      pushNotification(
        "event",
        `Todos os ${group.members.length} membros foram notificados`,
        `"${group.meetup.title}" em ${place?.nickname ?? "local"} — ${formatDatePt(draftMeetupDate)} às ${draftMeetupTime}.`,
        group.id,
      );
      render();
    });

    footer.append(prevBtn, nextBtn);
    return { body, footer };
  }

  // TELA 5: SALA DO GRUPO MOBILE-FIRST (ABAS: ENCONTRO | LEMBRETES | CHAT | LUGARES)
  function renderGroupMobile(group: ProtoGroup): { body: HTMLElement; footer: HTMLElement | null } {
    const body = el("div", "mobile-body");
    const myName = state.user?.name ?? "Igor";

    // Compact Hero
    const hero = el("section", "p-card group-hero-mobile");
    const banner = el("div", "group-cover-banner");
    if (group.customCoverDataUrl) {
      const img = el("img");
      img.src = group.customCoverDataUrl;
      img.alt = group.name;
      banner.append(img);
    } else {
      banner.append(createCoverSvg(group.coverKey, 102));
    }
    const inner = el("div", "group-hero-inner");
    const top = el("div", "group-hero-top");
    const badge = el("div", "group-icon-badge");
    badge.append(createGroupIconSvg(group.iconKey, 26));
    top.append(badge, el("span", "p-badge", `${group.members.length} pessoas`));
    inner.append(
      top,
      el("h1", "", group.name),
      el("p", "muted", group.description || group.members.join(", ")),
    );
    hero.append(banner, inner);
    body.append(hero);

    // Abas segmentadas mobile
    const tabs = el("div", "seg-tabs");
    tabs.setAttribute("role", "tablist");
    const pendingReminders = group.reminders.filter((r) => !r.done).length;
    const tabDefs: Array<{ key: GroupTab; label: string }> = [
      { key: "meetup", label: "Encontro" },
      {
        key: "reminders",
        label: pendingReminders > 0 ? `Lemb. (${pendingReminders})` : "Lembretes",
      },
      { key: "chat", label: "Chat" },
      { key: "places", label: "Lugares" },
    ];
    for (const t of tabDefs) {
      const b = el("button", "seg-tab", t.label);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(state.groupTab === t.key));
      b.addEventListener("click", () => {
        state.groupTab = t.key;
        render();
      });
      tabs.append(b);
    }
    body.append(tabs);

    let footer: HTMLElement | null = null;

    if (state.groupTab === "meetup") {
      // Faixa rápida do último lembrete (destacado e separado do chat!)
      const activeRem = group.reminders.find((r) => !r.done);
      if (activeRem) {
        const strip = el("button", "pinned-reminder-strip");
        strip.type = "button";
        strip.append(
          el("span", "", `📌 Lembrete: ${activeRem.text}`),
          el("strong", "", `Ver (${pendingReminders}) →`),
        );
        strip.addEventListener("click", () => {
          state.groupTab = "reminders";
          render();
        });
        body.append(strip);
      }

      if (!group.meetup) {
        const empty = el("section", "empty-box");
        empty.append(
          createGroupIconSvg(group.iconKey, 40),
          el("h2", "", "Nenhum encontro marcado"),
          el(
            "p",
            "muted",
            "Escolha o lugar, o dia e o horário. Todos do grupo recebem notificação na hora.",
          ),
        );
        const btn = el("button", "p-btn p-btn-primary p-btn-block", "+ Criar encontro");
        btn.type = "button";
        btn.addEventListener("click", () => {
          draftMeetupTitle = `Encontro — ${group.name}`;
          draftMeetupPlaceId = group.places[0]?.id ?? "";
          showInlineNewPlace = group.places.length === 0;
          state.createMeetupStep = 1;
          state.screen = "create-meetup";
          render();
        });
        empty.append(btn);
        body.append(empty);
      } else {
        const mt = group.meetup;
        const place = group.places.find((p) => p.id === mt.placeId) ?? null;
        const card = el("section", "p-card stack-sm");

        const topBadges = el("div", "row-between");
        topBadges.append(
          el("span", "p-badge p-badge-success", "Encontro marcado"),
          el(
            "span",
            "p-badge p-badge-accent",
            mt.eventNotificationsEnabled ? "🔔 Avisos ativos" : "Silenciado",
          ),
        );
        card.append(topBadges, el("h2", "", mt.title));

        const info = el("div", "p-card-soft stack-sm");
        info.append(
          el("strong", "", `📅 ${formatDatePt(mt.dateIso)} às ${mt.time}`),
          el(
            "span",
            "",
            `📍 ${place ? place.nickname : "A definir"}${place?.locationInput ? ` — ${place.locationInput}` : ""}`,
          ),
        );
        if (place) {
          const links = buildMapLinks(place);
          if (links) {
            const row = el("div", "chip-row");
            const gA = el("a", "p-btn p-btn-secondary p-btn-sm", "Google Maps");
            gA.href = links.mapsUrl;
            gA.target = "_blank";
            gA.rel = "noopener noreferrer";
            const wA = el("a", "p-btn p-btn-secondary p-btn-sm", "Waze");
            wA.href = links.wazeUrl;
            wA.target = "_blank";
            wA.rel = "noopener noreferrer";
            row.append(gA, wA);
            info.append(row);
          }
        }
        card.append(info);

        // RSVP grande para o polegar
        const myEntry = mt.members.find((m) => m.name === myName);
        const rsvpGrid = el("div", "rsvp-grid");
        for (const ch of [
          { key: "going" as RsvpChoice, label: "Vou" },
          { key: "maybe" as RsvpChoice, label: "Talvez" },
          { key: "not_going" as RsvpChoice, label: "Não vou" },
        ]) {
          const btn = el("button", "p-chip", ch.label);
          btn.type = "button";
          btn.setAttribute("aria-pressed", String(myEntry?.rsvp === ch.key));
          btn.addEventListener("click", () => {
            if (myEntry) myEntry.rsvp = ch.key;
            pushNotification(
              "rsvp",
              "Presença atualizada",
              `${myName} marcou "${ch.label}".`,
              group.id,
            );
            render();
          });
          rsvpGrid.append(btn);
        }

        const statuses = el("div", "chip-row");
        const labels: Record<RsvpChoice, string> = {
          going: "vai",
          maybe: "talvez",
          not_going: "não vai",
          pending: "pendente",
        };
        for (const m of mt.members) {
          statuses.append(el("span", "p-badge", `${m.name}: ${labels[m.rsvp]}`));
        }
        card.append(el("strong", "", "Você vai?"), rsvpGrid, statuses);

        // Botões de votação com prazo + simulações do protótipo
        const pollBtn = el(
          "button",
          "p-btn p-btn-accent p-btn-block p-btn-sm",
          state.showPollCreator ? "Fechar nova votação" : "🗳️ Abrir votação (lugar, dia ou hora)",
        );
        pollBtn.type = "button";
        pollBtn.addEventListener("click", () => {
          state.showPollCreator = !state.showPollCreator;
          render();
        });

        const utilRow = el("div", "row-between");
        const simRsvp = el("button", "p-btn p-btn-secondary p-btn-sm", "Simular amigos");
        simRsvp.type = "button";
        simRsvp.style.flex = "1";
        simRsvp.addEventListener("click", () => {
          const target =
            mt.members.find((m) => m.name !== myName && m.rsvp === "pending") ??
            mt.members.find((m) => m.name !== myName);
          if (target) {
            target.rsvp = target.rsvp === "going" ? "maybe" : "going";
            pushNotification(
              "rsvp",
              `${target.name} respondeu`,
              `${target.name} marcou "${labels[target.rsvp]}".`,
              group.id,
            );
            render();
          }
        });
        const simEventNotif = el("button", "p-btn p-btn-secondary p-btn-sm", "Aviso do evento");
        simEventNotif.type = "button";
        simEventNotif.style.flex = "1";
        simEventNotif.addEventListener("click", () => {
          pushNotification(
            "event",
            `Começa logo: ${mt.title}`,
            `${mt.time} em ${place?.nickname ?? "local combinado"}.`,
            group.id,
          );
          render();
        });
        utilRow.append(simRsvp, simEventNotif);
        card.append(pollBtn, utilRow);

        // Criador de votação com prazo
        if (state.showPollCreator) {
          const pf = el("form", "poll-box");
          pf.append(el("strong", "", "Propor alteração com prazo"));
          const sKind = el("select", "p-input");
          sKind.name = "kind";
          for (const [v, t] of [
            ["place", "Trocar lugar"],
            ["date", "Trocar dia"],
            ["time", "Trocar horário"],
          ]) {
            const o = el("option", "", t);
            o.value = v;
            sKind.append(o);
          }
          const i1 = el("input", "p-input");
          i1.name = "opt1";
          i1.required = true;
          i1.value = place ? `Manter: ${place.nickname}` : "Manter atual";
          const i2 = el("input", "p-input");
          i2.name = "opt2";
          i2.required = true;
          i2.placeholder = "Nova opção (ex.: Bar do Drink Bom / 20:30)";
          const sDead = el("select", "p-input");
          sDead.name = "deadline";
          for (const d of ["Prazo: em 2 horas", "Prazo: Hoje às 20:00", "Prazo: Amanhã às 12:00"]) {
            const o = el("option", "", d);
            o.value = d;
            sDead.append(o);
          }
          const go = el("button", "p-btn p-btn-primary p-btn-block p-btn-sm", "Abrir votação");
          go.type = "submit";
          pf.append(sKind, i1, i2, sDead, go);
          pf.addEventListener("submit", (ev) => {
            ev.preventDefault();
            const fd = new FormData(pf);
            const kind = String(fd.get("kind") ?? "place") as PollKind;
            const o1 = String(fd.get("opt1") ?? "").trim();
            const o2 = String(fd.get("opt2") ?? "").trim();
            const dead = String(fd.get("deadline") ?? "Hoje às 20:00");
            if (!o1 || !o2) return;
            const titleMap: Record<PollKind, string> = {
              place: "Votação para trocar o lugar",
              date: "Votação para trocar o dia",
              time: "Votação para trocar o horário",
            };
            mt.poll = {
              id: uid("poll"),
              kind,
              title: titleMap[kind],
              createdBy: myName,
              deadlineLabel: dead.replace(/^Prazo:\s*/, ""),
              closed: false,
              options: [
                { id: uid("o"), label: o1, voters: [] },
                { id: uid("o"), label: o2, voters: [myName] },
              ],
            };
            state.showPollCreator = false;
            pushNotification("poll", titleMap[kind], `${dead}. Vote agora!`, group.id);
            render();
          });
          card.append(pf);
        }

        // Votação ativa
        if (mt.poll) {
          const poll = mt.poll;
          const pBox = el("div", "poll-box");
          const pHead = el("div", "row-between");
          pHead.append(
            el("strong", "", `🗳️ ${poll.title}`),
            el("span", "p-badge", poll.closed ? "Encerrada" : `Prazo: ${poll.deadlineLabel}`),
          );
          pBox.append(pHead);
          const total = Math.max(
            1,
            poll.options.reduce((a, o) => a + o.voters.length, 0),
          );
          for (const opt of poll.options) {
            const mine = opt.voters.includes(myName);
            const b = el("button", "poll-option-btn");
            b.type = "button";
            b.disabled = poll.closed;
            b.setAttribute("aria-pressed", String(mine));
            const r = el("div", "row-between");
            r.append(
              el("span", "", `${mine ? "✓ " : ""}${opt.label}`),
              el("strong", "", `${opt.voters.length}`),
            );
            const tr = el("div", "poll-bar-track");
            const fl = el("div", "poll-bar-fill");
            fl.style.width = `${Math.round((opt.voters.length / total) * 100)}%`;
            tr.append(fl);
            b.append(r, tr);
            b.addEventListener("click", () => {
              if (poll.closed) return;
              opt.voters = mine ? opt.voters.filter((v) => v !== myName) : [...opt.voters, myName];
              render();
            });
            pBox.append(b);
          }
          if (!poll.closed) {
            const apply = el(
              "button",
              "p-btn p-btn-primary p-btn-sm p-btn-block",
              "Encerrar e aplicar vencedor",
            );
            apply.type = "button";
            apply.addEventListener("click", () => {
              const win = [...poll.options].sort((a, b) => b.voters.length - a.voters.length)[0];
              poll.closed = true;
              if (win)
                pushNotification(
                  "poll",
                  "Votação encerrada",
                  `Aplicado: "${win.label}".`,
                  group.id,
                );
              render();
            });
            pBox.append(apply);
          }
          card.append(pBox);
        }

        body.append(card);
      }
    } else if (state.groupTab === "reminders") {
      const wall = el("section", "reminders-wall");
      wall.append(
        el("h2", "", "📌 Lembretes do grupo"),
        el(
          "p",
          "",
          "Avisos práticos separados do chat para ninguém esquecer (ex.: tragam refrigerante).",
        ),
      );
      if (group.reminders.length === 0) {
        wall.append(el("small", "", "Nenhum lembrete ainda. Mande o primeiro abaixo!"));
      } else {
        for (const rem of group.reminders) {
          const item = el("div", "reminder-card");
          item.dataset.done = String(rem.done);
          const left = el("div");
          left.append(
            el("strong", "", rem.text),
            el("small", "muted", ` · ${rem.author} (${rem.time})`),
          );
          const btn = el(
            "button",
            "p-btn p-btn-secondary p-btn-sm",
            rem.done ? "Reabrir" : "Feito",
          );
          btn.type = "button";
          btn.addEventListener("click", () => {
            rem.done = !rem.done;
            render();
          });
          item.append(left, btn);
          wall.append(item);
        }
      }
      body.append(wall);

      // Composer fixo na zona do polegar (Lembrete!)
      const remFooter = el("form", "sticky-footer-bar");
      const inp = el("input", "p-input");
      inp.placeholder = "Novo lembrete (ex.: Tragam refrigerante)...";
      inp.required = true;
      inp.style.flex = "1";
      const send = el("button", "p-btn p-btn-primary p-btn-sm", "Fixar");
      send.type = "submit";
      remFooter.append(inp, send);
      remFooter.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const text = inp.value.trim();
        if (!text) return;
        group.reminders.unshift({
          id: uid("rem"),
          author: myName,
          text,
          time: nowTime(),
          done: false,
        });
        pushNotification("reminder", `Lembrete em ${group.name}`, `${myName}: ${text}`, group.id);
        render();
      });
      footer = remFooter;
    } else if (state.groupTab === "chat") {
      const feed = el("div", "chat-feed");
      if (group.chat.length === 0) {
        feed.append(el("p", "muted", "Converse com o grupo sobre dias e horários por aqui."));
      } else {
        for (const msg of group.chat) {
          const b = el("div", "chat-bubble");
          b.dataset.mine = String(msg.mine);
          b.append(
            el("span", "chat-meta", `${msg.author} · ${msg.time}`),
            el("span", "", msg.text),
          );
          feed.append(b);
        }
      }
      const quick = el("div", "chip-row");
      for (const qr of ["Sábado tá ótimo pra mim!", "Sexta tá ruim", "Bora votar outro lugar?"]) {
        const qBtn = el("button", "p-chip", qr);
        qBtn.type = "button";
        qBtn.addEventListener("click", () => {
          group.chat.push({ id: uid("m"), author: myName, text: qr, time: nowTime(), mine: true });
          scrollToBottomNext = true;
          render();
        });
        quick.append(qBtn);
      }
      body.append(feed, quick);

      // Composer fixo na zona do polegar (Chat!)
      const chatFooter = el("form", "sticky-footer-bar");
      const inp = el("input", "p-input");
      inp.placeholder = "Mensagem no chat...";
      inp.required = true;
      inp.style.flex = "1";
      const send = el("button", "p-btn p-btn-accent p-btn-sm", "Enviar");
      send.type = "submit";
      chatFooter.append(inp, send);
      chatFooter.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const text = inp.value.trim();
        if (!text) return;
        group.chat.push({ id: uid("m"), author: myName, text, time: nowTime(), mine: true });
        scrollToBottomNext = true;
        render();
      });
      footer = chatFooter;
    } else {
      // Aba Lugares
      const card = el("section", "p-card stack-sm");
      card.append(el("h2", "", `Lugares de ${group.name}`));
      if (group.places.length === 0) {
        card.append(el("p", "muted", "Nenhum lugar salvo ainda."));
      } else {
        for (const pl of group.places) {
          const item = el("div", "notif-item");
          const info = el("div");
          info.append(
            el("strong", "", pl.nickname),
            el("p", "muted", pl.locationInput || "Só apelido"),
          );
          item.append(info);
          const links = buildMapLinks(pl);
          if (links) {
            const row = el("div", "chip-row");
            const gA = el("a", "p-btn p-btn-secondary p-btn-sm", "Maps");
            gA.href = links.mapsUrl;
            gA.target = "_blank";
            gA.rel = "noopener noreferrer";
            const wA = el("a", "p-btn p-btn-secondary p-btn-sm", "Waze");
            wA.href = links.wazeUrl;
            wA.target = "_blank";
            wA.rel = "noopener noreferrer";
            row.append(gA, wA);
            item.append(row);
          }
          card.append(item);
        }
      }

      const addForm = el("form", "p-card-soft stack-sm");
      addForm.append(el("strong", "", "Adicionar novo lugar"));
      const nNick = el("input", "p-input");
      nNick.placeholder = "Apelido (ex.: Bar Central)";
      nNick.required = true;
      const nLoc = el("input", "p-input");
      nLoc.placeholder = "Texto ou link do Google Maps";
      const btn = el("button", "p-btn p-btn-primary p-btn-sm p-btn-block", "+ Salvar lugar");
      btn.type = "submit";
      addForm.append(nNick, nLoc, btn);
      addForm.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const nick = nNick.value.trim();
        if (!nick) return;
        const loc = nLoc.value.trim();
        group.places.push({
          id: uid("pl"),
          nickname: nick,
          locationInput: loc,
          isLink: isMapsUrl(loc),
        });
        render();
      });
      card.append(addForm);
      body.append(card);
    }

    return { body, footer };
  }

  function render(): void {
    const prevScroller = mount.querySelector<HTMLElement>(".mobile-body");
    const prevScrollTop = prevScroller?.scrollTop ?? 0;
    const nextRoute = routeKey();
    const sameRoute = nextRoute === lastRouteKey;
    lastRouteKey = nextRoute;

    syncStudioChrome();
    updatePhoneScale();
    persist();
    clear(mount);

    let bodyNode: HTMLElement;

    if (state.screen === "login" || !state.user) {
      syncIosChrome("bg");
      bodyNode = renderLoginScreen();
      mount.append(bodyNode);
    } else if (state.screen === "create-group") {
      syncIosChrome("surface");
      mount.append(
        renderMobileTopBar("Novo grupo", () => {
          state.screen = "home";
          render();
        }),
      );
      const { body, footer } = renderCreateGroupWizard();
      bodyNode = body;
      mount.append(body, footer);
    } else if (state.screen === "create-meetup") {
      const grp = activeGroup();
      if (!grp) {
        state.screen = "home";
        render();
        return;
      }
      syncIosChrome("surface");
      mount.append(
        renderMobileTopBar("Novo encontro", () => {
          state.screen = "group";
          render();
        }),
      );
      const { body, footer } = renderCreateMeetupWizard(grp);
      bodyNode = body;
      mount.append(body, footer);
    } else if (state.screen === "group") {
      const grp = activeGroup();
      if (!grp) {
        state.screen = "home";
        render();
        return;
      }
      syncIosChrome("surface");
      mount.append(
        renderMobileTopBar(grp.name, () => {
          state.screen = "home";
          render();
        }),
      );
      const { body, footer } = renderGroupMobile(grp);
      bodyNode = body;
      mount.append(body, footer ?? renderBottomNav());
    } else {
      syncIosChrome("surface");
      mount.append(renderMobileTopBar());
      if (state.screen === "search") bodyNode = renderSearchBody();
      else if (state.screen === "notifications") bodyNode = renderNotificationsBody();
      else bodyNode = renderHomeBody();
      mount.append(bodyNode, renderBottomNav());
    }

    const pushBanner = renderPushBanner();
    if (pushBanner) mount.append(pushBanner);
    const sheet = renderNotificationSheet();
    if (sheet) mount.append(sheet);

    enhanceMobileScroll(bodyNode);

    if (scrollToBottomNext) {
      scrollToBottomNext = false;
      requestAnimationFrame(() => {
        bodyNode.scrollTo({ top: bodyNode.scrollHeight, behavior: "smooth" });
      });
    } else if (sameRoute && prevScrollTop > 0) {
      bodyNode.scrollTop = prevScrollTop;
    }
  }

  window.addEventListener("resize", updatePhoneScale);

  // Controles do estúdio
  for (const btn of root.querySelectorAll<HTMLButtonElement>("[data-set-identity]")) {
    btn.addEventListener("click", () => {
      state.identity = btn.dataset.setIdentity as IdentityKey;
      render();
    });
  }
  document.getElementById("btn-vp-mobile")?.addEventListener("click", () => {
    state.viewport = "mobile";
    render();
  });
  document.getElementById("btn-vp-mobile-320")?.addEventListener("click", () => {
    state.viewport = "mobile-320";
    render();
  });
  document.getElementById("btn-vp-desktop")?.addEventListener("click", () => {
    state.viewport = "desktop";
    render();
  });
  document.getElementById("btn-load-demo")?.addEventListener("click", () => {
    state = createDemoState(state.identity, state.viewport);
    render();
  });
  document.getElementById("btn-reset-proto")?.addEventListener("click", () => {
    state = createInitialState(state.identity, state.viewport);
    render();
  });

  render();
}

initPrototype();
