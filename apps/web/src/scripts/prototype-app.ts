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

type Screen = "login" | "home" | "create-group" | "group" | "create-meetup";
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
  viewport: "desktop" | "mobile";
  screen: Screen;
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

const STORAGE_KEY = "favo_design_proto_v1";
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
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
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

function createInitialState(): ProtoState {
  return {
    identity: "mel-petroleo",
    viewport: "desktop",
    screen: "login",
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

function createPopulatedDemoState(
  identity: IdentityKey,
  viewport: "desktop" | "mobile",
): ProtoState {
  const gId = "demo-group-1";
  const p1: ProtoPlace = {
    id: "p-bar",
    nickname: "Bar do Drink Bom",
    locationInput: "https://maps.google.com/?q=-15.821,-47.901",
    isLink: true,
  };
  const p2: ProtoPlace = {
    id: "p-casa",
    nickname: "Casa do Léo (mesa grande)",
    locationInput: "SQN 308 Bloco A — interfone 402",
    isLink: false,
  };
  const satIso = addDaysIso(3);
  const sunIso = addDaysIso(4);

  return {
    identity,
    viewport,
    screen: "group",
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
        description: "Magic, jogos de tabuleiro e conversa boa sem perder o lugar nem o horário.",
        coverKey: "colmeia-mel",
        customCoverDataUrl: null,
        iconKey: "cards",
        members: ["Igor", "Gabi", "Léo", "Rafa"],
        places: [p1, p2],
        meetup: {
          id: "m-demo-1",
          title: "Noite de Commander + Catan",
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
              { id: "opt-1", label: "Manter: Casa do Léo (mesa grande)", voters: ["Igor", "Léo"] },
              { id: "opt-2", label: "Mudar para: Bar do Drink Bom", voters: ["Gabi"] },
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
          {
            id: "rem-2",
            author: "Gabi",
            text: "Levar 1 deck reserva para quem estiver sem",
            time: "18:22",
            done: true,
          },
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
            text: "Sexta tá ruim pra mim, mas sábado eu consigo abrir a mesa aqui.",
            time: "18:08",
            mine: false,
          },
          {
            id: "c-3",
            author: "Igor",
            text: "Fechado! Já abri o encontro e deixei o link do mapa nos lugares.",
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
    ],
    notifications: [
      {
        id: "n-1",
        kind: "poll",
        title: "Votação aberta em Jogatina de Sábado",
        body: "Gabi abriu votação para trocar o lugar (prazo: Hoje às 21:00).",
        time: "18:24",
        unread: true,
        groupId: gId,
      },
      {
        id: "n-2",
        kind: "reminder",
        title: "Novo lembrete do grupo",
        body: "Léo mandou um lembrete: Tragam refrigerante e gelo!",
        time: "18:10",
        unread: true,
        groupId: gId,
      },
      {
        id: "n-3",
        kind: "event",
        title: "Encontro criado — grupo notificado",
        body: `Todos os 4 membros foram avisados: ${formatDatePt(satIso)} às 19:00 (${formatDatePt(sunIso)} como alternativa).`,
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
    const qIdentity = params.get("identidade") as IdentityKey | null;
    const qScreen = params.get("tela");
    const qViewport = params.get("vp");

    if (qScreen === "demo" || qScreen === "criar-encontro") {
      const demo = createPopulatedDemoState(
        IDENTITIES.some((i) => i.key === qIdentity) && qIdentity ? qIdentity : "mel-petroleo",
        qViewport === "mobile" ? "mobile" : "desktop",
      );
      if (qScreen === "criar-encontro") demo.screen = "create-meetup";
      return demo;
    }

    if (qScreen === "home-vazia") {
      const freshEmpty = createInitialState();
      if (qIdentity && IDENTITIES.some((i) => i.key === qIdentity)) freshEmpty.identity = qIdentity;
      if (qViewport === "mobile") freshEmpty.viewport = "mobile";
      freshEmpty.user = { name: "Igor", email: "igor@favo.app", provider: "google" };
      freshEmpty.screen = "home";
      return freshEmpty;
    }

    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ProtoState;
        if (qIdentity && IDENTITIES.some((i) => i.key === qIdentity)) {
          parsed.identity = qIdentity;
        }
        if (qViewport === "mobile" || qViewport === "desktop") {
          parsed.viewport = qViewport;
        }
        if (qScreen === "login" || qScreen === "home" || qScreen === "create-group") {
          parsed.screen = qScreen;
          if (qScreen !== "login" && !parsed.user) {
            parsed.user = { name: "Igor", email: "igor@favo.app", provider: "google" };
          }
        }
        return parsed;
      }
    } catch {}

    const fresh = createInitialState();
    if (qIdentity && IDENTITIES.some((i) => i.key === qIdentity)) fresh.identity = qIdentity;
    if (qViewport === "mobile") fresh.viewport = "mobile";
    if (qScreen === "home" || qScreen === "create-group") {
      fresh.user = { name: "Igor", email: "igor@favo.app", provider: "google" };
      fresh.screen = qScreen;
    }
    return fresh;
  })();

  // Estado temporário do formulário de criação de grupo
  let draftGroupName = "";
  let draftGroupDesc = "";
  let draftCover: CoverKey = "colmeia-mel";
  let draftCustomCover: string | null = null;
  let draftIcon: GroupIconKey = "cards";
  let draftMembers: string[] = ["Gabi", "Léo"];
  let draftPlaces: ProtoPlace[] = [];

  // Estado temporário do formulário de criação de encontro
  let draftMeetupTitle = "";
  let draftMeetupPlaceId = "";
  let draftMeetupDate = addDaysIso(2);
  let draftMeetupTime = "19:00";
  let showInlineNewPlace = false;

  function persist(): void {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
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
    state.toast = `${title}: ${body}`;
  }

  function activeGroup(): ProtoGroup | null {
    return state.groups.find((g) => g.id === state.activeGroupId) ?? null;
  }

  function syncStudioChrome(): void {
    if (!root) return;
    root.dataset.identity = state.identity;
    root.dataset.viewport = state.viewport;

    for (const btn of root.querySelectorAll<HTMLButtonElement>("[data-set-identity]")) {
      btn.setAttribute("aria-pressed", String(btn.dataset.setIdentity === state.identity));
    }
    const vpDesk = document.getElementById("btn-vp-desktop");
    const vpMob = document.getElementById("btn-vp-mobile");
    vpDesk?.setAttribute("aria-pressed", String(state.viewport === "desktop"));
    vpMob?.setAttribute("aria-pressed", String(state.viewport === "mobile"));
  }

  function renderTopBar(): HTMLElement {
    const bar = el("header", "app-topbar");
    const brandBtn = el("button", "brand-btn");
    brandBtn.type = "button";
    brandBtn.append(createGroupIconSvg("hive", 26), el("span", "", "Favo"));
    brandBtn.addEventListener("click", () => {
      state.screen = "home";
      state.notifOpen = false;
      render();
    });

    const actions = el("div", "topbar-actions");
    const unreadCount = state.notifications.filter((n) => n.unread).length;
    const notifBtn = el("button", "notif-btn");
    notifBtn.type = "button";
    notifBtn.setAttribute("aria-expanded", String(state.notifOpen));
    const badge = el("span", "notif-badge", String(unreadCount));
    badge.dataset.count = String(unreadCount);
    notifBtn.append(el("span", "", "Notificações"), badge);
    notifBtn.addEventListener("click", () => {
      state.notifOpen = !state.notifOpen;
      render();
    });

    const userPill = el("span", "p-badge", state.user?.name ?? "Usuário");
    actions.append(notifBtn, userPill);
    bar.append(brandBtn, actions);
    return bar;
  }

  function renderNotificationsDrawer(): HTMLElement | null {
    if (!state.notifOpen) return null;
    const drawer = el("section", "notif-drawer");
    drawer.setAttribute("aria-label", "Barra de notificações");
    const head = el("div", "row-between");
    head.append(el("h2", "", "Notificações"));
    const markBtn = el("button", "p-btn p-btn-secondary p-btn-sm", "Marcar tudo como lido");
    markBtn.type = "button";
    markBtn.addEventListener("click", () => {
      for (const n of state.notifications) n.unread = false;
      render();
    });
    head.append(markBtn);
    drawer.append(head);

    const list = el("ul", "notif-list");
    if (state.notifications.length === 0) {
      list.append(
        el("li", "notif-item", "Nenhuma notificação ainda. Crie um grupo ou marque um encontro!"),
      );
    } else {
      for (const item of state.notifications.slice(0, 8)) {
        const li = el("li", "notif-item");
        li.dataset.unread = String(item.unread);
        const textWrap = el("div");
        textWrap.append(el("strong", "", item.title), el("p", "muted", item.body));
        const meta = el("div", "stack-sm");
        meta.style.alignItems = "flex-end";
        meta.append(el("small", "muted", item.time));
        if (item.groupId) {
          const openBtn = el("button", "p-btn p-btn-secondary p-btn-sm", "Abrir");
          openBtn.type = "button";
          openBtn.addEventListener("click", () => {
            item.unread = false;
            state.activeGroupId = item.groupId ?? null;
            state.screen = "group";
            state.notifOpen = false;
            render();
          });
          meta.append(openBtn);
        }
        li.append(textWrap, meta);
        list.append(li);
      }
    }
    drawer.append(list);
    return drawer;
  }

  function renderToast(): HTMLElement | null {
    if (!state.toast) return null;
    const toast = el("div", "proto-toast");
    toast.setAttribute("role", "status");
    toast.append(el("span", "", state.toast));
    const closeBtn = el("button", "p-btn p-btn-secondary p-btn-sm", "Ok");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", () => {
      state.toast = null;
      render();
    });
    toast.append(closeBtn);
    return toast;
  }

  // TELA 1: LOGIN COM GOOGLE SSO OU CRIAR CONTA
  function renderLoginScreen(): HTMLElement {
    const idMeta = IDENTITIES.find((i) => i.key === state.identity) ?? IDENTITIES[0];
    const shell = el("section", "login-shell proto-screen");

    const left = el("div", "login-brand-panel");
    const brandTop = el("div", "stack-md");
    const brandRow = el("div", "chip-row");
    brandRow.append(
      createGroupIconSvg("hive", 34),
      el("span", "p-badge-accent p-badge", idMeta.name),
    );
    brandTop.append(
      brandRow,
      el("h1", "", "Marque encontros com seu grupo sem perder o lugar nem o horário."),
      el(
        "p",
        "muted",
        "Crie seu favo, salve lugares com apelido e link do mapa, marque encontros com notificação automática, abra votações com prazo e separe lembretes do chat.",
      ),
    );

    const paletteNote = el("div", "p-card");
    paletteNote.append(
      el("strong", "", `Paleta em teste: ${idMeta.name}`),
      el("p", "muted", idMeta.tagline),
    );
    const swatchRow = el("div", "chip-row");
    for (const [label, hex] of [
      ["Amarelo queimado", idMeta.primaryHex],
      ["Mel", idMeta.honeyHex],
      ["Contraste", idMeta.accentHex],
    ]) {
      const chip = el("span", "p-badge", `${label} ${hex}`);
      const dot = el("span", "swatch-dot");
      dot.style.background = hex;
      chip.prepend(dot);
      swatchRow.append(chip);
    }
    paletteNote.append(swatchRow);
    left.append(brandTop, paletteNote);

    const right = el("div", "p-card stack-md");
    right.append(
      el("h2", "", state.authMode === "login" ? "Entrar no Favo" : "Criar sua conta"),
      el(
        "p",
        "muted",
        "Use sua conta Google em um clique ou cadastre-se com e-mail para começar seu primeiro grupo.",
      ),
    );

    const googleBtn = el("button", "p-btn p-btn-google");
    googleBtn.type = "button";
    googleBtn.append(createGoogleIconSvg(), el("span", "", "Continuar com Google"));
    googleBtn.addEventListener("click", () => {
      state.user = { name: "Igor", email: "igor@gmail.com", provider: "google" };
      state.screen = "home";
      pushNotification(
        "group",
        "Bem-vindo ao Favo!",
        "Você entrou com Google. Crie seu primeiro grupo ou procure um grupo existente.",
      );
      render();
    });
    right.append(googleBtn);

    const sep = el("p", "muted", "— ou use seu e-mail —");
    sep.style.textAlign = "center";
    sep.style.margin = "0.2rem 0";
    right.append(sep);

    const form = el("form");
    if (state.authMode === "signup") {
      const fName = el("div", "p-field");
      const lName = el("label", "", "Seu nome");
      lName.htmlFor = "auth-name";
      const iName = el("input");
      iName.id = "auth-name";
      iName.name = "name";
      iName.required = true;
      iName.placeholder = "Ex.: Igor Beduin";
      fName.append(lName, iName);
      form.append(fName);
    }

    const fEmail = el("div", "p-field");
    const lEmail = el("label", "", "E-mail");
    lEmail.htmlFor = "auth-email";
    const iEmail = el("input");
    iEmail.id = "auth-email";
    iEmail.name = "email";
    iEmail.type = "email";
    iEmail.required = true;
    iEmail.placeholder = "voce@exemplo.com";
    fEmail.append(lEmail, iEmail);

    const fPass = el("div", "p-field");
    const lPass = el("label", "", "Senha");
    lPass.htmlFor = "auth-pass";
    const iPass = el("input");
    iPass.id = "auth-pass";
    iPass.name = "password";
    iPass.type = "password";
    iPass.required = true;
    iPass.minLength = 6;
    iPass.placeholder = "••••••••";
    fPass.append(lPass, iPass);

    const submitBtn = el(
      "button",
      "p-btn p-btn-primary",
      state.authMode === "login" ? "Entrar com e-mail" : "Criar conta e começar",
    );
    submitBtn.type = "submit";
    submitBtn.style.width = "100%";

    form.append(fEmail, fPass, submitBtn);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(form);
      const email = String(fd.get("email") ?? "igor@favo.app").trim();
      const name = String(fd.get("name") ?? "").trim() || email.split("@")[0] || "Igor";
      state.user = { name, email, provider: "email" };
      state.screen = "home";
      pushNotification(
        "group",
        state.authMode === "signup" ? "Conta criada!" : "Sessão iniciada",
        "Agora você pode criar seu primeiro grupo ou procurar um grupo.",
      );
      render();
    });
    right.append(form);

    const switchBtn = el(
      "button",
      "p-btn p-btn-secondary",
      state.authMode === "login"
        ? "Ainda não tenho conta — Criar conta"
        : "Já tenho conta — Entrar",
    );
    switchBtn.type = "button";
    switchBtn.style.width = "100%";
    switchBtn.addEventListener("click", () => {
      state.authMode = state.authMode === "login" ? "signup" : "login";
      render();
    });
    right.append(switchBtn);

    shell.append(left, right);
    return shell;
  }

  // TELA 2: HOME (MEUS GRUPOS + BUSCAR GRUPO + NOTIFICAÇÕES + CRIAR GRUPO)
  function renderHomeScreen(): HTMLElement {
    const wrap = el("div", "proto-screen stack-md");

    const head = el("div", "row-between");
    const titleBox = el("div");
    titleBox.append(
      el("h1", "", "Seus grupos"),
      el("p", "muted", "Escolha um grupo para combinar encontros ou crie um novo favo."),
    );
    const createBtn = el("button", "p-btn p-btn-primary", "+ Criar grupo");
    createBtn.type = "button";
    createBtn.addEventListener("click", () => {
      draftGroupName = "";
      draftGroupDesc = "";
      draftCover = "colmeia-mel";
      draftCustomCover = null;
      draftIcon = "cards";
      draftMembers = ["Gabi", "Léo"];
      draftPlaces = [];
      state.screen = "create-group";
      render();
    });
    head.append(titleBox, createBtn);
    wrap.append(head);

    // Procurar um grupo
    const searchCard = el("div", "p-card");
    const searchField = el("div", "p-field");
    searchField.style.marginBottom = "0";
    const sLabel = el("label", "", "Procurar um grupo");
    sLabel.htmlFor = "home-search-input";
    const sInput = el("input");
    sInput.id = "home-search-input";
    sInput.type = "search";
    sInput.value = state.searchQuery;
    sInput.placeholder =
      "Busque entre seus grupos ou encontre grupos abertos (ex.: Commander, Livro, Cinema)...";
    sInput.addEventListener("input", () => {
      state.searchQuery = sInput.value;
      render();
      const ref = document.getElementById("home-search-input") as HTMLInputElement | null;
      if (ref) {
        ref.focus();
        ref.setSelectionRange(ref.value.length, ref.value.length);
      }
    });
    searchField.append(sLabel, sInput);
    searchCard.append(searchField);
    wrap.append(searchCard);

    const q = state.searchQuery.trim().toLowerCase();
    const filteredMine = state.groups.filter(
      (g) => !q || g.name.toLowerCase().includes(q) || g.description.toLowerCase().includes(q),
    );

    if (state.groups.length === 0) {
      const empty = el("div", "empty-box");
      empty.append(
        createGroupIconSvg("hive", 48),
        el("h2", "", "Você ainda não tem nenhum grupo"),
        el(
          "p",
          "muted",
          "Comece criando seu primeiro grupo com seus amigos e os lugares onde vocês costumam se encontrar.",
        ),
      );
      const ctaRow = el("div", "chip-row");
      const startBtn = el("button", "p-btn p-btn-primary", "Criar meu primeiro grupo");
      startBtn.type = "button";
      startBtn.addEventListener("click", () => {
        state.screen = "create-group";
        render();
      });
      const sampleBtn = el("button", "p-btn p-btn-secondary", "Carregar cenário com exemplos");
      sampleBtn.type = "button";
      sampleBtn.addEventListener("click", () => {
        state = createPopulatedDemoState(state.identity, state.viewport);
        state.screen = "home";
        render();
      });
      ctaRow.append(startBtn, sampleBtn);
      empty.append(ctaRow);
      wrap.append(empty);
    } else {
      const grid = el("div", "p-grid-3");
      for (const group of filteredMine) {
        const card = el("article", "p-card");
        card.style.padding = "0";
        card.style.overflow = "hidden";
        const coverWrap = el("div", "group-cover-banner");
        coverWrap.style.height = "90px";
        if (group.customCoverDataUrl) {
          const img = el("img");
          img.src = group.customCoverDataUrl;
          img.alt = `Capa de ${group.name}`;
          coverWrap.append(img);
        } else {
          coverWrap.append(createCoverSvg(group.coverKey, 90));
        }
        const body = el("div", "stack-sm");
        body.style.padding = "0.95rem 1rem 1rem";

        const titleRow = el("div", "row-between");
        const nameWrap = el("div", "chip-row");
        nameWrap.append(createGroupIconSvg(group.iconKey, 22), el("strong", "", group.name));
        titleRow.append(nameWrap);

        body.append(
          titleRow,
          el("p", "muted", group.description || "Sem descrição"),
          el(
            "span",
            group.meetup ? "p-badge p-badge-success" : "p-badge",
            group.meetup
              ? `Próximo encontro: ${formatDatePt(group.meetup.dateIso)} às ${group.meetup.time}`
              : "Nenhum encontro marcado",
          ),
          el(
            "small",
            "muted",
            `${group.members.length} pessoas · ${group.places.length} lugar(es)`,
          ),
        );

        const openBtn = el("button", "p-btn p-btn-accent p-btn-sm", "Abrir grupo");
        openBtn.type = "button";
        openBtn.addEventListener("click", () => {
          state.activeGroupId = group.id;
          state.screen = "group";
          render();
        });
        body.append(openBtn);
        card.append(coverWrap, body);
        grid.append(card);
      }
      wrap.append(grid);
    }

    // Resultados de busca / descobrir grupos abertos
    const discoverMatches = DISCOVERABLE_GROUPS.filter(
      (dg) =>
        !state.groups.some((g) => g.name === dg.name) &&
        (!q || dg.name.toLowerCase().includes(q) || dg.description.toLowerCase().includes(q)),
    );

    if (discoverMatches.length > 0) {
      const discSection = el("section", "stack-sm");
      discSection.append(
        el(
          "h2",
          "",
          q
            ? `Grupos encontrados para "${state.searchQuery}"`
            : "Procurar e descobrir grupos abertos",
        ),
      );
      const dGrid = el("div", "p-grid-3");
      for (const dg of discoverMatches) {
        const card = el("article", "p-card-soft stack-sm");
        const top = el("div", "chip-row");
        top.append(createGroupIconSvg(dg.iconKey, 22), el("strong", "", dg.name));
        card.append(top, el("p", "muted", dg.description));
        const joinBtn = el("button", "p-btn p-btn-secondary p-btn-sm", "Entrar no grupo");
        joinBtn.type = "button";
        joinBtn.addEventListener("click", () => {
          const newG: ProtoGroup = {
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
                id: uid("msg"),
                author: dg.members[0] ?? "Amigo",
                text: "Bem-vindo ao grupo!",
                time: nowTime(),
                mine: false,
              },
            ],
          };
          state.groups.unshift(newG);
          state.activeGroupId = newG.id;
          state.screen = "group";
          pushNotification(
            "group",
            `Você entrou em ${newG.name}`,
            "Agora você já pode ver e marcar encontros.",
          );
          render();
        });
        card.append(joinBtn);
        dGrid.append(card);
      }
      discSection.append(dGrid);
      wrap.append(discSection);
    }

    return wrap;
  }

  // TELA 3: CRIAR GRUPO (NOME, DESCRIÇÃO, CAPA, ÍCONE, PESSOAS, LUGARES COM APELIDO E LINK/TEXTO)
  function renderCreateGroupScreen(): HTMLElement {
    const wrap = el("div", "proto-screen stack-md");

    const header = el("div", "row-between");
    const backBtn = el("button", "p-btn p-btn-secondary p-btn-sm", "← Voltar");
    backBtn.type = "button";
    backBtn.addEventListener("click", () => {
      state.screen = "home";
      render();
    });
    header.append(el("h1", "", "Criar novo grupo"), backBtn);
    wrap.append(header);

    const form = el("form", "stack-md");

    // Bloco 1: Nome & Descrição
    const basicCard = el("section", "p-card");
    basicCard.append(el("h2", "", "1. Identidade do grupo"));

    const fName = el("div", "p-field");
    const lName = el("label", "", "Nome do grupo");
    lName.htmlFor = "cg-name";
    const iName = el("input");
    iName.id = "cg-name";
    iName.required = true;
    iName.value = draftGroupName;
    iName.placeholder = "Ex.: Magic de Sexta, Turma do Bar, Clube do Livro";
    iName.addEventListener("input", () => {
      draftGroupName = iName.value;
    });
    fName.append(lName, iName);

    const fDesc = el("div", "p-field");
    const lDesc = el("label", "", "Descrição do grupo");
    lDesc.htmlFor = "cg-desc";
    const iDesc = el("textarea");
    iDesc.id = "cg-desc";
    iDesc.value = draftGroupDesc;
    iDesc.placeholder = "Para que serve este grupo e qual o clima dos encontros?";
    iDesc.addEventListener("input", () => {
      draftGroupDesc = iDesc.value;
    });
    fDesc.append(lDesc, iDesc);

    // Capa + Upload local opcional
    const coverLabel = el("p", "", "Imagem de capa");
    coverLabel.style.fontWeight = "700";
    coverLabel.style.margin = "0.5rem 0 0.4rem";
    const coverGrid = el("div", "cover-picker-grid");
    for (const cov of GROUP_COVERS) {
      const btn = el("button", "cover-option");
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(!draftCustomCover && draftCover === cov.key));
      btn.append(createCoverSvg(cov.key, 56), el("span", "", cov.label));
      btn.addEventListener("click", () => {
        draftCover = cov.key;
        draftCustomCover = null;
        render();
      });
      coverGrid.append(btn);
    }

    const fileWrap = el("div", "p-field");
    fileWrap.style.marginTop = "0.65rem";
    const fFileLabel = el("label", "", "Ou envie uma foto própria para a capa (opcional)");
    fFileLabel.htmlFor = "cg-cover-file";
    const fFileInput = el("input");
    fFileInput.id = "cg-cover-file";
    fFileInput.type = "file";
    fFileInput.accept = "image/*";
    fFileInput.addEventListener("change", () => {
      const file = fFileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          draftCustomCover = reader.result;
          render();
        }
      };
      reader.readAsDataURL(file);
    });
    fileWrap.append(fFileLabel, fFileInput);

    // Ícone pré-definido
    const iconLabel = el("p", "", "Ícone do grupo (pré-definidos)");
    iconLabel.style.fontWeight = "700";
    iconLabel.style.margin = "0.5rem 0 0.4rem";
    const iconGrid = el("div", "icon-picker-grid");
    for (const ic of GROUP_ICONS) {
      const btn = el("button", "icon-option");
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(draftIcon === ic.key));
      btn.append(createGroupIconSvg(ic.key, 24), el("span", "", ic.label));
      btn.addEventListener("click", () => {
        draftIcon = ic.key;
        render();
      });
      iconGrid.append(btn);
    }

    basicCard.append(fName, fDesc, coverLabel, coverGrid, fileWrap, iconLabel, iconGrid);
    form.append(basicCard);

    // Bloco 2: Pessoas
    const peopleCard = el("section", "p-card stack-sm");
    peopleCard.append(
      el("h2", "", "2. Pessoas do grupo"),
      el("p", "muted", "Selecione amigos conhecidos ou adicione alguém pelo nome."),
    );

    const chips = el("div", "chip-row");
    for (const friend of SUGGESTED_FRIENDS) {
      const selected = draftMembers.includes(friend);
      const chip = el("button", "p-chip", selected ? `✓ ${friend}` : `+ ${friend}`);
      chip.type = "button";
      chip.setAttribute("aria-pressed", String(selected));
      chip.addEventListener("click", () => {
        draftMembers = selected
          ? draftMembers.filter((m) => m !== friend)
          : [...draftMembers, friend];
        render();
      });
      chips.append(chip);
    }
    peopleCard.append(chips);

    const addPersonRow = el("div", "row-between");
    const customPersonInput = el("input");
    customPersonInput.type = "text";
    customPersonInput.placeholder = "Adicionar outra pessoa (ex.: Pedro)";
    customPersonInput.style.flex = "1";
    customPersonInput.style.minHeight = "44px";
    customPersonInput.style.padding = "0.5rem 0.75rem";
    customPersonInput.style.borderRadius = "var(--p-radius-control)";
    customPersonInput.style.border = "var(--p-border-w) solid var(--p-border)";
    customPersonInput.style.background = "var(--p-surface)";
    customPersonInput.style.color = "var(--p-ink)";
    const addPersonBtn = el("button", "p-btn p-btn-secondary p-btn-sm", "Adicionar");
    addPersonBtn.type = "button";
    addPersonBtn.addEventListener("click", () => {
      const name = customPersonInput.value.trim();
      if (!name || draftMembers.includes(name)) return;
      draftMembers = [...draftMembers, name];
      render();
    });
    addPersonRow.append(customPersonInput, addPersonBtn);
    peopleCard.append(
      addPersonRow,
      el(
        "small",
        "muted",
        `Participantes selecionados: ${[state.user?.name ?? "Igor", ...draftMembers].join(", ")}`,
      ),
    );
    form.append(peopleCard);

    // Bloco 3: Lugares com apelido + texto ou link do Google Maps
    const placesCard = el("section", "p-card stack-sm");
    placesCard.append(
      el("h2", "", "3. Lugares conhecidos do grupo"),
      el(
        "p",
        "muted",
        "Cada lugar tem um apelido e pode ser só texto ou um link do Google Maps para abrir direto no Maps/Waze.",
      ),
    );

    const pGrid = el("div", "p-grid-2");
    const fNick = el("div", "p-field");
    const lNick = el("label", "", "Nome apelido do lugar");
    lNick.htmlFor = "cg-place-nick";
    const iNick = el("input");
    iNick.id = "cg-place-nick";
    iNick.placeholder = "Ex.: Bar do Drink Bom ou Casa do Léo";
    fNick.append(lNick, iNick);

    const fLoc = el("div", "p-field");
    const lLoc = el("label", "", "Texto de referência ou link do Google Maps");
    lLoc.htmlFor = "cg-place-loc";
    const iLoc = el("input");
    iLoc.id = "cg-place-loc";
    iLoc.placeholder = "Ex.: CLS 109 Bloco B ou https://maps.google.com/?q=...";
    fLoc.append(lLoc, iLoc);
    pGrid.append(fNick, fLoc);

    const addPlaceBtn = el("button", "p-btn p-btn-secondary p-btn-sm", "+ Adicionar lugar à lista");
    addPlaceBtn.type = "button";
    addPlaceBtn.addEventListener("click", () => {
      const nickname = iNick.value.trim();
      if (!nickname) return;
      const loc = iLoc.value.trim();
      draftPlaces = [
        ...draftPlaces,
        { id: uid("pl"), nickname, locationInput: loc, isLink: isMapsUrl(loc) },
      ];
      render();
    });

    placesCard.append(pGrid, addPlaceBtn);

    if (draftPlaces.length > 0) {
      const list = el("div", "stack-sm");
      for (const pl of draftPlaces) {
        const row = el("div", "notif-item");
        const info = el("div");
        info.append(
          el("strong", "", pl.nickname),
          el(
            "p",
            "muted",
            pl.locationInput
              ? `${pl.isLink ? "Link de mapa: " : "Referência: "}${pl.locationInput}`
              : "Apenas apelido",
          ),
        );
        const rmBtn = el("button", "p-btn p-btn-secondary p-btn-sm", "Remover");
        rmBtn.type = "button";
        rmBtn.addEventListener("click", () => {
          draftPlaces = draftPlaces.filter((x) => x.id !== pl.id);
          render();
        });
        row.append(info, rmBtn);
        list.append(row);
      }
      placesCard.append(list);
    } else {
      const quickSample = el(
        "button",
        "p-btn p-btn-secondary p-btn-sm",
        "Preencher 2 lugares de exemplo",
      );
      quickSample.type = "button";
      quickSample.addEventListener("click", () => {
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
            locationInput: "SQN 308 Bloco A — perto da padaria",
            isLink: false,
          },
        ];
        render();
      });
      placesCard.append(quickSample);
    }
    form.append(placesCard);

    const submitRow = el("div", "row-between");
    const submitBtn = el("button", "p-btn p-btn-primary", "Criar grupo");
    submitBtn.type = "submit";
    submitRow.append(submitBtn);
    form.append(submitRow);

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const name = draftGroupName.trim();
      if (!name) return;
      const myName = state.user?.name ?? "Igor";
      const members = Array.from(new Set([myName, ...draftMembers]));
      const created: ProtoGroup = {
        id: uid("grp"),
        name,
        description: draftGroupDesc.trim(),
        coverKey: draftCover,
        customCoverDataUrl: draftCustomCover,
        iconKey: draftIcon,
        members,
        places: [...draftPlaces],
        meetup: null,
        reminders: [],
        chat: [],
      };
      state.groups.unshift(created);
      state.activeGroupId = created.id;
      state.screen = "group";
      pushNotification(
        "group",
        `Grupo "${created.name}" criado`,
        `${members.length} pessoa(s) e ${created.places.length} lugar(es) salvos.`,
        created.id,
      );
      render();
    });

    wrap.append(form);
    return wrap;
  }

  // TELA 4: CRIAR ENCONTRO (LUGAR DA LISTA OU NOVO + PICKERS DE DIA E HORÁRIO + NOTIFICAÇÃO AUTOMÁTICA)
  function renderCreateMeetupScreen(group: ProtoGroup): HTMLElement {
    const wrap = el("div", "proto-screen stack-md");

    const head = el("div", "row-between");
    const backBtn = el("button", "p-btn p-btn-secondary p-btn-sm", "← Voltar para o grupo");
    backBtn.type = "button";
    backBtn.addEventListener("click", () => {
      state.screen = "group";
      render();
    });
    head.append(el("h1", "", `Criar encontro em ${group.name}`), backBtn);
    wrap.append(head);

    if (!draftMeetupPlaceId && group.places[0]) {
      draftMeetupPlaceId = group.places[0].id;
    }

    const form = el("form", "stack-md");

    // Título opcional
    const titleCard = el("section", "p-card");
    const fTitle = el("div", "p-field");
    fTitle.style.marginBottom = "0";
    const lTitle = el("label", "", "Nome do encontro");
    lTitle.htmlFor = "cm-title";
    const iTitle = el("input");
    iTitle.id = "cm-title";
    iTitle.value = draftMeetupTitle || `Encontro — ${group.name}`;
    iTitle.required = true;
    iTitle.addEventListener("input", () => {
      draftMeetupTitle = iTitle.value;
    });
    fTitle.append(lTitle, iTitle);
    titleCard.append(fTitle);
    form.append(titleCard);

    // Lugar: lista salva OU adicionar novo
    const placeCard = el("section", "p-card stack-sm");
    placeCard.append(el("h2", "", "1. Escolha o lugar"));
    if (group.places.length > 0) {
      const pGrid = el("div", "p-grid-2");
      for (const pl of group.places) {
        const btn = el("button", "place-pick-card");
        btn.type = "button";
        btn.setAttribute("aria-pressed", String(draftMeetupPlaceId === pl.id));
        btn.append(
          el("strong", "", pl.nickname),
          el("small", "muted", pl.locationInput || "Local salvo sem endereço"),
        );
        btn.addEventListener("click", () => {
          draftMeetupPlaceId = pl.id;
          render();
        });
        pGrid.append(btn);
      }
      placeCard.append(pGrid);
    } else {
      placeCard.append(
        el("p", "muted", "Este grupo ainda não tem lugares salvos. Adicione um abaixo."),
      );
      showInlineNewPlace = true;
    }

    const toggleNewBtn = el(
      "button",
      "p-btn p-btn-secondary p-btn-sm",
      showInlineNewPlace ? "Fechar novo lugar" : "+ Adicionar um lugar novo",
    );
    toggleNewBtn.type = "button";
    toggleNewBtn.addEventListener("click", () => {
      showInlineNewPlace = !showInlineNewPlace;
      render();
    });
    placeCard.append(toggleNewBtn);

    if (showInlineNewPlace) {
      const box = el("div", "p-card-soft stack-sm");
      const nNick = el("input");
      nNick.placeholder = "Apelido do novo lugar (ex.: Café da 204)";
      nNick.style.minHeight = "44px";
      nNick.style.padding = "0.5rem 0.75rem";
      nNick.style.borderRadius = "var(--p-radius-control)";
      nNick.style.border = "var(--p-border-w) solid var(--p-border)";
      nNick.style.background = "var(--p-surface)";
      nNick.style.color = "var(--p-ink)";
      const nLoc = el("input");
      nLoc.placeholder = "Texto ou link do Google Maps";
      nLoc.style.minHeight = "44px";
      nLoc.style.padding = "0.5rem 0.75rem";
      nLoc.style.borderRadius = "var(--p-radius-control)";
      nLoc.style.border = "var(--p-border-w) solid var(--p-border)";
      nLoc.style.background = "var(--p-surface)";
      nLoc.style.color = "var(--p-ink)";
      const saveNewBtn = el("button", "p-btn p-btn-accent p-btn-sm", "Salvar e selecionar lugar");
      saveNewBtn.type = "button";
      saveNewBtn.addEventListener("click", () => {
        const nickname = nNick.value.trim();
        if (!nickname) return;
        const loc = nLoc.value.trim();
        const createdPlace: ProtoPlace = {
          id: uid("pl"),
          nickname,
          locationInput: loc,
          isLink: isMapsUrl(loc),
        };
        group.places.push(createdPlace);
        draftMeetupPlaceId = createdPlace.id;
        showInlineNewPlace = false;
        render();
      });
      box.append(nNick, nLoc, saveNewBtn);
      placeCard.append(box);
    }
    form.append(placeCard);

    // Pickers de Dia e Horário
    const dtCard = el("section", "p-card stack-sm");
    dtCard.append(el("h2", "", "2. Escolha o dia e o horário"));

    const quickDays = [
      { label: "Hoje", iso: addDaysIso(0) },
      { label: "Amanhã", iso: addDaysIso(1) },
      { label: formatDatePt(addDaysIso(2)), iso: addDaysIso(2) },
      { label: formatDatePt(addDaysIso(3)), iso: addDaysIso(3) },
      { label: formatDatePt(addDaysIso(4)), iso: addDaysIso(4) },
    ];
    const dayGrid = el("div", "picker-grid");
    for (const d of quickDays) {
      const btn = el("button", "p-chip", d.label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(draftMeetupDate === d.iso));
      btn.addEventListener("click", () => {
        draftMeetupDate = d.iso;
        render();
      });
      dayGrid.append(btn);
    }

    const fDate = el("div", "p-field");
    const lDate = el("label", "", "Ou escolha qualquer data no calendário");
    lDate.htmlFor = "cm-date";
    const iDate = el("input");
    iDate.id = "cm-date";
    iDate.type = "date";
    iDate.value = draftMeetupDate;
    iDate.required = true;
    iDate.addEventListener("change", () => {
      draftMeetupDate = iDate.value;
      render();
    });
    fDate.append(lDate, iDate);

    const timeSlots = ["12:00", "15:00", "18:00", "19:00", "20:00", "21:30"];
    const timeGrid = el("div", "picker-grid");
    for (const t of timeSlots) {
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
    const lTime = el("label", "", "Ou ajuste o horário exato");
    lTime.htmlFor = "cm-time";
    const iTime = el("input");
    iTime.id = "cm-time";
    iTime.type = "time";
    iTime.value = draftMeetupTime;
    iTime.required = true;
    iTime.addEventListener("change", () => {
      draftMeetupTime = iTime.value;
      render();
    });
    fTime.append(lTime, iTime);

    dtCard.append(
      el("strong", "", "Dia"),
      dayGrid,
      fDate,
      el("strong", "", "Horário"),
      timeGrid,
      fTime,
    );
    form.append(dtCard);

    const notifyHint = el(
      "div",
      "p-card-soft",
      `Notificação automática: todas as ${group.members.length} pessoas de "${group.name}" serão avisadas assim que você criar o encontro.`,
    );
    const submitBtn = el("button", "p-btn p-btn-primary", "Criar encontro e notificar grupo");
    submitBtn.type = "submit";
    form.append(notifyHint, submitBtn);

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (!draftMeetupPlaceId) {
        state.toast = "Adicione ou selecione um lugar para o encontro.";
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
        members: group.members.map((m) => ({
          name: m,
          rsvp: m === myName ? "going" : "pending",
        })),
        poll: null,
      };
      state.screen = "group";
      pushNotification(
        "event",
        `Todos os ${group.members.length} membros foram notificados`,
        `"${group.meetup.title}" marcado em ${place?.nickname ?? "local"} — ${formatDatePt(draftMeetupDate)} às ${draftMeetupTime}.`,
        group.id,
      );
      render();
    });

    wrap.append(form);
    return wrap;
  }

  // TELA 5: SALA DO GRUPO (ENCONTRO VAZIO OU ATIVO + RSVP + VOTAÇÃO COM PRAZO + LEMBRETES + CHAT)
  function renderGroupScreen(group: ProtoGroup): HTMLElement {
    const wrap = el("div", "proto-screen stack-md");
    const myName = state.user?.name ?? "Igor";

    // Hero do grupo com capa e ícone
    const heroCard = el("section", "p-card group-hero-card");
    const banner = el("div", "group-cover-banner");
    if (group.customCoverDataUrl) {
      const img = el("img");
      img.src = group.customCoverDataUrl;
      img.alt = `Capa de ${group.name}`;
      banner.append(img);
    } else {
      banner.append(createCoverSvg(group.coverKey, 132));
    }
    const heroBody = el("div", "group-hero-body");
    const heroLeft = el("div", "chip-row");
    heroLeft.style.alignItems = "flex-start";
    const iconBadge = el("div", "group-icon-badge");
    iconBadge.append(createGroupIconSvg(group.iconKey, 28));
    const titleText = el("div");
    titleText.append(
      el("h1", "", group.name),
      el("p", "muted", group.description || "Grupo pronto para organizar encontros."),
      el("small", "muted", `Pessoas (${group.members.length}): ${group.members.join(", ")}`),
    );
    heroLeft.append(iconBadge, titleText);

    const backBtn = el("button", "p-btn p-btn-secondary p-btn-sm", "← Meus grupos");
    backBtn.type = "button";
    backBtn.addEventListener("click", () => {
      state.screen = "home";
      render();
    });
    heroBody.append(heroLeft, backBtn);
    heroCard.append(banner, heroBody);
    wrap.append(heroCard);

    // Grid principal: Esquerda (Encontro + Votação + Lugares) | Direita (Lembretes separados + Chat)
    const layout = el("div", "group-layout");

    // COLUNA ESQUERDA: ENCONTRO & LUGARES
    const leftCol = el("div", "stack-md");

    if (!group.meetup) {
      const emptyMeetup = el("section", "empty-box");
      emptyMeetup.append(
        createGroupIconSvg(group.iconKey, 40),
        el("h2", "", "Nenhum encontro marcado ainda"),
        el(
          "p",
          "muted",
          "Escolha o lugar, o dia e o horário. Todas as pessoas do grupo recebem notificação na hora.",
        ),
      );
      const createMeetupBtn = el("button", "p-btn p-btn-primary", "+ Criar encontro");
      createMeetupBtn.type = "button";
      createMeetupBtn.addEventListener("click", () => {
        draftMeetupTitle = `Encontro — ${group.name}`;
        draftMeetupPlaceId = group.places[0]?.id ?? "";
        showInlineNewPlace = group.places.length === 0;
        state.screen = "create-meetup";
        render();
      });
      emptyMeetup.append(createMeetupBtn);
      leftCol.append(emptyMeetup);
    } else {
      const mt = group.meetup;
      const selectedPlace = group.places.find((p) => p.id === mt.placeId) ?? null;
      const mtCard = el("section", "p-card stack-sm");

      const mtHead = el("div", "row-between");
      mtHead.append(
        el("span", "p-badge p-badge-success", "Encontro marcado"),
        el(
          "span",
          "p-badge p-badge-accent",
          mt.eventNotificationsEnabled ? "Avisos do evento: ativos" : "Avisos silenciados",
        ),
      );
      mtCard.append(mtHead, el("h2", "", mt.title));

      // Data, Hora e Lugar com links de mapa
      const details = el("div", "p-card-soft stack-sm");
      details.append(
        el("strong", "", `📅 ${formatDatePt(mt.dateIso)} às ${mt.time}`),
        el(
          "div",
          "",
          `📍 ${selectedPlace ? selectedPlace.nickname : "Lugar a definir"}${
            selectedPlace?.locationInput ? ` — ${selectedPlace.locationInput}` : ""
          }`,
        ),
      );
      if (selectedPlace) {
        const mapLinks = buildMapLinks(selectedPlace);
        if (mapLinks) {
          const linkRow = el("div", "chip-row");
          const gLink = el("a", "p-btn p-btn-secondary p-btn-sm", "Abrir no Google Maps");
          gLink.href = mapLinks.mapsUrl;
          gLink.target = "_blank";
          gLink.rel = "noopener noreferrer";
          const wLink = el("a", "p-btn p-btn-secondary p-btn-sm", "Abrir no Waze");
          wLink.href = mapLinks.wazeUrl;
          wLink.target = "_blank";
          wLink.rel = "noopener noreferrer";
          linkRow.append(gLink, wLink);
          details.append(linkRow);
        }
      }
      mtCard.append(details);

      // RSVP do usuário + lista de presença
      const myEntry = mt.members.find((m) => m.name === myName);
      const rsvpRow = el("div", "chip-row");
      const rsvpChoices: Array<{ key: RsvpChoice; label: string }> = [
        { key: "going", label: "Vou" },
        { key: "maybe", label: "Talvez" },
        { key: "not_going", label: "Não vou" },
      ];
      for (const ch of rsvpChoices) {
        const btn = el("button", "p-chip", ch.label);
        btn.type = "button";
        btn.setAttribute("aria-pressed", String(myEntry?.rsvp === ch.key));
        btn.addEventListener("click", () => {
          if (myEntry) myEntry.rsvp = ch.key;
          pushNotification(
            "rsvp",
            "Presença atualizada",
            `${myName} marcou "${ch.label}" em ${mt.title}.`,
            group.id,
          );
          render();
        });
        rsvpRow.append(btn);
      }

      const simRsvpBtn = el(
        "button",
        "p-btn p-btn-secondary p-btn-sm",
        "Simular resposta dos amigos",
      );
      simRsvpBtn.type = "button";
      simRsvpBtn.addEventListener("click", () => {
        const pending = mt.members.find((m) => m.name !== myName && m.rsvp === "pending");
        const target = pending ?? mt.members.find((m) => m.name !== myName);
        if (target) {
          target.rsvp = target.rsvp === "going" ? "maybe" : "going";
          const txt = target.rsvp === "going" ? "confirmou que vai" : "marcou talvez";
          pushNotification(
            "rsvp",
            `${target.name} respondeu ao encontro`,
            `${target.name} ${txt} em ${mt.title}.`,
            group.id,
          );
          render();
        }
      });

      const statusList = el("div", "chip-row");
      const labelMap: Record<RsvpChoice, string> = {
        going: "vai",
        maybe: "talvez",
        not_going: "não vai",
        pending: "aguardando",
      };
      for (const m of mt.members) {
        statusList.append(el("span", "p-badge", `${m.name}: ${labelMap[m.rsvp]}`));
      }

      mtCard.append(el("strong", "", "Sua confirmação"), rsvpRow, statusList);

      // Ações do evento (Notificações do evento + Abrir votação para trocar lugar/dia/horário)
      const eventActions = el("div", "chip-row");
      const pollToggleBtn = el(
        "button",
        "p-btn p-btn-accent p-btn-sm",
        state.showPollCreator
          ? "Fechar formulário de votação"
          : "Abrir votação (trocar lugar, dia ou hora)",
      );
      pollToggleBtn.type = "button";
      pollToggleBtn.addEventListener("click", () => {
        state.showPollCreator = !state.showPollCreator;
        render();
      });

      const eventBellBtn = el(
        "button",
        "p-btn p-btn-secondary p-btn-sm",
        "Simular notificação do evento",
      );
      eventBellBtn.type = "button";
      eventBellBtn.addEventListener("click", () => {
        pushNotification(
          "event",
          `Lembrete do evento: ${mt.title}`,
          `Começa às ${mt.time} em ${selectedPlace?.nickname ?? "local combinado"}.`,
          group.id,
        );
        render();
      });
      eventActions.append(pollToggleBtn, simRsvpBtn, eventBellBtn);
      mtCard.append(eventActions);

      // Formulário para abrir votação com prazo
      if (state.showPollCreator) {
        const pForm = el("form", "poll-box stack-sm");
        pForm.append(el("h3", "", "Abrir votação para alterar o encontro"));
        const fKind = el("div", "p-field");
        const lKind = el("label", "", "O que votar?");
        lKind.htmlFor = "poll-kind";
        const sKind = el("select");
        sKind.id = "poll-kind";
        sKind.name = "kind";
        for (const [val, txt] of [
          ["place", "Trocar o lugar"],
          ["date", "Trocar o dia"],
          ["time", "Trocar o horário"],
        ]) {
          const opt = el("option", "", txt);
          opt.value = val;
          sKind.append(opt);
        }
        fKind.append(lKind, sKind);

        const fOpt1 = el("div", "p-field");
        const lOpt1 = el("label", "", "Opção 1");
        lOpt1.htmlFor = "poll-opt1";
        const iOpt1 = el("input");
        iOpt1.id = "poll-opt1";
        iOpt1.name = "opt1";
        iOpt1.required = true;
        iOpt1.value = selectedPlace ? `Manter: ${selectedPlace.nickname}` : "Manter atual";
        fOpt1.append(lOpt1, iOpt1);

        const fOpt2 = el("div", "p-field");
        const lOpt2 = el("label", "", "Opção 2 (nova proposta)");
        lOpt2.htmlFor = "poll-opt2";
        const iOpt2 = el("input");
        iOpt2.id = "poll-opt2";
        iOpt2.name = "opt2";
        iOpt2.required = true;
        iOpt2.placeholder = "Ex.: Bar do Drink Bom ou Domingo às 17:00";
        fOpt2.append(lOpt2, iOpt2);

        const fDeadline = el("div", "p-field");
        const lDead = el("label", "", "Prazo para votar");
        lDead.htmlFor = "poll-deadline";
        const sDead = el("select");
        sDead.id = "poll-deadline";
        sDead.name = "deadline";
        for (const dLabel of ["Em 2 horas", "Hoje às 20:00", "Amanhã às 12:00", "Sexta às 18:00"]) {
          const opt = el("option", "", dLabel);
          opt.value = dLabel;
          sDead.append(opt);
        }
        fDeadline.append(lDead, sDead);

        const launchPollBtn = el(
          "button",
          "p-btn p-btn-primary p-btn-sm",
          "Abrir votação e avisar grupo",
        );
        launchPollBtn.type = "submit";
        pForm.append(fKind, fOpt1, fOpt2, fDeadline, launchPollBtn);

        pForm.addEventListener("submit", (ev) => {
          ev.preventDefault();
          const fd = new FormData(pForm);
          const kind = String(fd.get("kind") ?? "place") as PollKind;
          const opt1 = String(fd.get("opt1") ?? "").trim();
          const opt2 = String(fd.get("opt2") ?? "").trim();
          const deadline = String(fd.get("deadline") ?? "Hoje às 20:00");
          if (!opt1 || !opt2) return;
          const kindTitle: Record<PollKind, string> = {
            place: "Votação para trocar o lugar",
            date: "Votação para trocar o dia",
            time: "Votação para trocar o horário",
          };
          mt.poll = {
            id: uid("poll"),
            kind,
            title: kindTitle[kind],
            createdBy: myName,
            deadlineLabel: deadline,
            closed: false,
            options: [
              { id: uid("o"), label: opt1, voters: [] },
              { id: uid("o"), label: opt2, voters: [myName] },
            ],
          };
          state.showPollCreator = false;
          pushNotification(
            "poll",
            `${kindTitle[kind]} aberta`,
            `Prazo para votar: ${deadline}.`,
            group.id,
          );
          render();
        });
        mtCard.append(pForm);
      }

      // Card da votação ativa
      if (mt.poll) {
        const poll = mt.poll;
        const pollBox = el("div", "poll-box stack-sm");
        const pHead = el("div", "row-between");
        pHead.append(
          el("strong", "", `🗳️ ${poll.title}`),
          el("span", "p-badge", poll.closed ? "Encerrada" : `Prazo: ${poll.deadlineLabel}`),
        );
        pollBox.append(pHead);

        const totalVotes = Math.max(
          1,
          poll.options.reduce((acc, o) => acc + o.voters.length, 0),
        );

        for (const opt of poll.options) {
          const votedByMe = opt.voters.includes(myName);
          const btn = el("button", "poll-option-btn");
          btn.type = "button";
          btn.disabled = poll.closed;
          btn.setAttribute("aria-pressed", String(votedByMe));
          const top = el("div", "row-between");
          top.append(
            el("span", "", `${votedByMe ? "✓ " : ""}${opt.label}`),
            el("strong", "", `${opt.voters.length} voto(s)`),
          );
          const track = el("div", "poll-bar-track");
          const fill = el("div", "poll-bar-fill");
          fill.style.width = `${Math.round((opt.voters.length / totalVotes) * 100)}%`;
          track.append(fill);
          btn.append(top, track);
          btn.addEventListener("click", () => {
            if (poll.closed) return;
            opt.voters = votedByMe
              ? opt.voters.filter((v) => v !== myName)
              : [...opt.voters, myName];
            render();
          });
          pollBox.append(btn);
        }

        if (!poll.closed) {
          const applyBtn = el(
            "button",
            "p-btn p-btn-primary p-btn-sm",
            "Encerrar e aplicar vencedor",
          );
          applyBtn.type = "button";
          applyBtn.addEventListener("click", () => {
            const winner = [...poll.options].sort((a, b) => b.voters.length - a.voters.length)[0];
            poll.closed = true;
            if (winner) {
              pushNotification(
                "poll",
                "Votação encerrada!",
                `Opção vencedora aplicada: "${winner.label}".`,
                group.id,
              );
            }
            render();
          });
          pollBox.append(applyBtn);
        }

        mtCard.append(pollBox);
      }

      leftCol.append(mtCard);
    }

    // Lugares salvos do grupo (sempre visíveis e fáceis de abrir no Maps/Waze)
    const placesBox = el("section", "p-card stack-sm");
    placesBox.append(el("h3", "", `Lugares do grupo (${group.places.length})`));
    if (group.places.length === 0) {
      placesBox.append(el("p", "muted", "Nenhum lugar salvo ainda."));
    } else {
      for (const pl of group.places) {
        const row = el("div", "notif-item");
        const info = el("div");
        info.append(
          el("strong", "", pl.nickname),
          el("p", "muted", pl.locationInput || "Apenas apelido"),
        );
        const links = buildMapLinks(pl);
        row.append(info);
        if (links) {
          const a = el("a", "p-btn p-btn-secondary p-btn-sm", "Maps");
          a.href = links.mapsUrl;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          row.append(a);
        }
        placesBox.append(row);
      }
    }
    leftCol.append(placesBox);

    // COLUNA DIREITA: LEMBRETES (SEPARADO DO CHAT!) + CHAT DO GRUPO
    const rightCol = el("div", "stack-md");

    // 1. LEMBRETES DO GRUPO (visual de destaque âmbar, distinto das mensagens!)
    const remPanel = el("section", "reminders-panel stack-sm");
    const remHead = el("div", "row-between");
    remHead.append(
      el("h3", "", "📌 Lembretes do grupo"),
      el("span", "p-badge", "Separado do chat"),
    );
    remPanel.append(
      remHead,
      el(
        "p",
        "",
        "Coisas importantes que não podem se perder na conversa (ex.: tragam refrigerante).",
      ),
    );

    if (group.reminders.length === 0) {
      remPanel.append(el("small", "", "Nenhum lembrete fixado ainda."));
    } else {
      for (const rem of group.reminders) {
        const row = el("div", "reminder-item");
        row.dataset.done = String(rem.done);
        const txt = el("div");
        txt.append(
          el("strong", "", rem.text),
          el("small", "muted", ` — ${rem.author} · ${rem.time}`),
        );
        const toggle = el(
          "button",
          "p-btn p-btn-secondary p-btn-sm",
          rem.done ? "Desfazer" : "Feito",
        );
        toggle.type = "button";
        toggle.addEventListener("click", () => {
          rem.done = !rem.done;
          render();
        });
        row.append(txt, toggle);
        remPanel.append(row);
      }
    }

    const remForm = el("form", "row-between");
    const remInput = el("input");
    remInput.placeholder = "Mandar lembrete (ex.: Tragam refrigerante)...";
    remInput.required = true;
    remInput.style.flex = "1";
    remInput.style.minHeight = "44px";
    remInput.style.padding = "0.5rem 0.75rem";
    remInput.style.borderRadius = "var(--p-radius-control)";
    remInput.style.border = "1px solid var(--p-reminder-border)";
    remInput.style.background = "var(--p-surface)";
    remInput.style.color = "var(--p-ink)";
    const remBtn = el("button", "p-btn p-btn-primary p-btn-sm", "Mandar lembrete");
    remBtn.type = "submit";
    remForm.append(remInput, remBtn);
    remForm.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const text = remInput.value.trim();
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
    remPanel.append(remForm);
    rightCol.append(remPanel);

    // 2. CHAT DO GRUPO
    const chatPanel = el("section", "chat-panel");
    chatPanel.append(el("h3", "", "💬 Chat do grupo"));

    const feed = el("div", "chat-feed");
    if (group.chat.length === 0) {
      feed.append(
        el("p", "muted", "Nenhuma mensagem ainda. Combine dias e horários com a turma por aqui."),
      );
    } else {
      for (const msg of group.chat) {
        const bubble = el("div", "chat-bubble");
        bubble.dataset.mine = String(msg.mine);
        bubble.append(
          el("span", "chat-meta", `${msg.author} · ${msg.time}`),
          el("span", "", msg.text),
        );
        feed.append(bubble);
      }
    }
    chatPanel.append(feed);

    const quickReplies = el("div", "chip-row");
    for (const qr of [
      "Sábado tá ótimo pra mim!",
      "Sexta tá ruim pra mim",
      "Bora votar outro lugar?",
    ]) {
      const qBtn = el("button", "p-chip", qr);
      qBtn.type = "button";
      qBtn.addEventListener("click", () => {
        group.chat.push({ id: uid("msg"), author: myName, text: qr, time: nowTime(), mine: true });
        render();
      });
      quickReplies.append(qBtn);
    }
    chatPanel.append(quickReplies);

    const chatForm = el("form", "row-between");
    const chatInput = el("input");
    chatInput.placeholder = "Escreva no chat do grupo...";
    chatInput.required = true;
    chatInput.style.flex = "1";
    chatInput.style.minHeight = "44px";
    chatInput.style.padding = "0.5rem 0.75rem";
    chatInput.style.borderRadius = "var(--p-radius-control)";
    chatInput.style.border = "var(--p-border-w) solid var(--p-border)";
    chatInput.style.background = "var(--p-surface)";
    chatInput.style.color = "var(--p-ink)";
    const chatBtn = el("button", "p-btn p-btn-accent p-btn-sm", "Enviar");
    chatBtn.type = "submit";
    chatForm.append(chatInput, chatBtn);
    chatForm.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;
      group.chat.push({ id: uid("msg"), author: myName, text, time: nowTime(), mine: true });
      render();
    });
    chatPanel.append(chatForm);
    rightCol.append(chatPanel);

    layout.append(leftCol, rightCol);
    wrap.append(layout);
    return wrap;
  }

  function render(): void {
    syncStudioChrome();
    persist();
    clear(mount);

    if (state.screen === "login" || !state.user) {
      mount.append(renderLoginScreen());
      return;
    }

    mount.append(renderTopBar());
    const toast = renderToast();
    if (toast) mount.append(toast);
    const drawer = renderNotificationsDrawer();
    if (drawer) mount.append(drawer);

    if (state.screen === "home") {
      mount.append(renderHomeScreen());
      return;
    }
    if (state.screen === "create-group") {
      mount.append(renderCreateGroupScreen());
      return;
    }
    const grp = activeGroup();
    if (!grp) {
      state.screen = "home";
      mount.append(renderHomeScreen());
      return;
    }
    if (state.screen === "create-meetup") {
      mount.append(renderCreateMeetupScreen(grp));
      return;
    }
    mount.append(renderGroupScreen(grp));
  }

  // Controles do estúdio no topo (troca ao vivo de identidade, viewport e cenários)
  for (const btn of root.querySelectorAll<HTMLButtonElement>("[data-set-identity]")) {
    btn.addEventListener("click", () => {
      const next = btn.dataset.setIdentity as IdentityKey;
      state.identity = next;
      render();
    });
  }

  document.getElementById("btn-vp-desktop")?.addEventListener("click", () => {
    state.viewport = "desktop";
    render();
  });
  document.getElementById("btn-vp-mobile")?.addEventListener("click", () => {
    state.viewport = "mobile";
    render();
  });
  document.getElementById("btn-load-demo")?.addEventListener("click", () => {
    state = createPopulatedDemoState(state.identity, state.viewport);
    render();
  });
  document.getElementById("btn-reset-proto")?.addEventListener("click", () => {
    state = createInitialState();
    state.identity = (root.dataset.identity as IdentityKey) || "mel-petroleo";
    state.viewport = (root.dataset.viewport as "desktop" | "mobile") || "desktop";
    render();
  });

  render();
}

initPrototype();
