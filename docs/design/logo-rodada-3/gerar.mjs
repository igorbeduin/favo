// Gera a rodada 3 de logos do Favo (issue #40): SVGs individuais + pranchas HTML.
// Uso: node docs/design/logo-rodada-3/gerar.mjs
// Tudo é vetor desenhado à mão em código (sem fontes externas e sem imagem gerada por IA).

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------------------
// Paletas (derivadas do /prototipo, identidade "Mel & Petróleo")
// ---------------------------------------------------------------------------
const PALETTES = {
  creme: {
    label: "Sobre creme",
    bg: "#FFF8E6",
    ink: "#1D1308",
    honey: "#E8A31E",
    amber: "#8C4B00",
    accent: "#0F4C5C",
    paper: "#FFFFFF",
    onhoney: "#1D1308",
    onink: "#E8A31E",
  },
  mel: {
    label: "Sobre mel escuro",
    bg: "#D4942A",
    ink: "#1D1308",
    honey: "#FFE3A1",
    amber: "#6E3A00",
    accent: "#0F4C5C",
    paper: "#FFF8E6",
    onhoney: "#1D1308",
    onink: "#FFE3A1",
  },
  noite: {
    label: "Sobre mel noturno",
    bg: "#2B1A08",
    ink: "#FFF1D2",
    honey: "#F0B443",
    amber: "#C77A0A",
    accent: "#7CC6D2",
    paper: "#3A2410",
    onhoney: "#2B1A08",
    onink: "#2B1A08",
  },
  umacor: {
    label: "Uma cor só",
    bg: "#FFFFFF",
    ink: "#000000",
    honey: "#000000",
    amber: "#000000",
    accent: "#000000",
    paper: "#FFFFFF",
    onhoney: "#FFFFFF",
    onink: "#FFFFFF",
  },
};

// ---------------------------------------------------------------------------
// Geometria
// ---------------------------------------------------------------------------
const r2 = (n) => Math.round(n * 100) / 100;

/** Vértices de um hexágono. pointy = vértice no topo; senão, lado no topo. */
function hexPoints(cx, cy, r, pointy = true) {
  const start = pointy ? -90 : 0;
  return Array.from({ length: 6 }, (_, k) => {
    const a = ((start + 60 * k) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

/** Caminho de polígono com cantos arredondados (raio aproximado rad). */
function roundedPoly(pts, rad = 0) {
  if (!rad) return `M${pts.map((p) => p.map(r2).join(" ")).join(" L")} Z`;
  const n = pts.length;
  let d = "";
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    const toward = (a, b, dist) => {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      const t = Math.min(dist / len, 0.5);
      return [a[0] + dx * t, a[1] + dy * t];
    };
    const p1 = toward(cur, prev, rad);
    const p2 = toward(cur, next, rad);
    d += `${i === 0 ? "M" : "L"}${r2(p1[0])} ${r2(p1[1])} Q${r2(cur[0])} ${r2(cur[1])} ${r2(p2[0])} ${r2(p2[1])} `;
  }
  return `${d}Z`;
}

const hex = (cx, cy, r, { pointy = true, rad = 0 } = {}) =>
  roundedPoly(hexPoints(cx, cy, r, pointy), rad);

// ---------------------------------------------------------------------------
// Logotipo monolinear desenhado à mão: "favo" / "FAVO"
// Cada letra devolve { d (traços), fills (formas cheias), adv (avanço) }.
// ---------------------------------------------------------------------------
function wordmark({
  base = 80,
  xh = 44,
  w = 9,
  track = 7,
  upper = false,
  o = "circle", // circle | hex | hexFill
  a = "circle", // circle | hex
  drip = false,
  cap = "round",
  join = "round",
  color = "{ink}",
  oColor = "{honey}",
} = {}) {
  let x = w / 2;
  let dripX = 0;
  let dripY = 0;
  const strokes = [];
  const extra = [];
  const R = xh / 2;

  if (!upper) {
    // f
    const fr = xh * 0.3;
    const asc = xh * 1.5;
    const sx = x + xh * 0.2;
    strokes.push(
      `M${r2(sx)} ${base} V${r2(base - asc + fr)} A${r2(fr)} ${r2(fr)} 0 0 1 ${r2(sx + fr)} ${r2(base - asc)} H${r2(sx + fr + xh * 0.08)}`,
      `M${r2(x)} ${r2(base - xh)} H${r2(sx + xh * 0.38)}`,
    );
    dripX = sx + xh * 0.38;
    dripY = base - xh;
    x = sx + fr + xh * 0.08 + w + track;
    // a
    if (a === "hex") {
      strokes.push(roundedPoly(hexPoints(x + R, base - R, R + w * 0.15, false), w * 0.4));
      x += 2 * (R + w * 0.15);
      strokes.push(`M${r2(x)} ${r2(base - xh)} V${base}`);
    } else {
      strokes.push(
        `M${r2(x + 2 * R)} ${r2(base - R)} A${R} ${R} 0 1 0 ${r2(x)} ${r2(base - R)} A${R} ${R} 0 1 0 ${r2(x + 2 * R)} ${r2(base - R)}`,
        `M${r2(x + 2 * R)} ${r2(base - xh)} V${base}`,
      );
      x += 2 * R;
    }
    x += w + track;
    // v
    const vw = xh * 0.98;
    strokes.push(
      `M${r2(x)} ${r2(base - xh)} L${r2(x + vw / 2)} ${base} L${r2(x + vw)} ${r2(base - xh)}`,
    );
    if (drip) {
      // Pingo de mel escorrendo da ponta direita do travessão do f.
      const cx = dripX;
      const y0 = dripY;
      const k = w * 0.68;
      extra.push(
        `<path d="M${r2(cx - k * 0.7)} ${r2(y0)} C${r2(cx - k * 0.6)} ${r2(y0 + k * 1.9)} ${r2(cx - k)} ${r2(y0 + k * 2.2)} ${r2(cx - k)} ${r2(y0 + k * 2.8)} A${r2(k)} ${r2(k)} 0 0 0 ${r2(cx + k)} ${r2(y0 + k * 2.8)} C${r2(cx + k)} ${r2(y0 + k * 2.2)} ${r2(cx + k * 0.6)} ${r2(y0 + k * 1.9)} ${r2(cx + k * 0.7)} ${r2(y0)} Z" fill="${oColor}"/>`,
      );
    }
    x += vw + w + track;
  } else {
    // F A V O em caixa alta geométrica (altura = xh * 1.3)
    const H = xh * 1.3;
    const top = base - H;
    strokes.push(
      `M${r2(x)} ${base} V${r2(top)} H${r2(x + H * 0.55)}`,
      `M${r2(x)} ${r2(top + H * 0.47)} H${r2(x + H * 0.45)}`,
    );
    x += H * 0.55 + w + track;
    const aw = H * 0.86;
    strokes.push(`M${r2(x)} ${base} L${r2(x + aw / 2)} ${r2(top)} L${r2(x + aw)} ${base}`);
    extra.push(
      `<path d="${hex(x + aw / 2, base - H * 0.3, H * 0.13, { rad: 1 })}" fill="${oColor}"/>`,
    );
    x += aw + track * 0.4;
    strokes.push(`M${r2(x)} ${r2(top)} L${r2(x + aw / 2)} ${base} L${r2(x + aw)} ${r2(top)}`);
    x += aw + w + track;
  }

  // o
  const oR = upper ? xh * 0.65 : R;
  const ocx = x + oR;
  const ocy = base - oR;
  if (o === "circle") {
    strokes.push(
      `M${r2(ocx + oR)} ${r2(ocy)} A${r2(oR)} ${r2(oR)} 0 1 0 ${r2(ocx - oR)} ${r2(ocy)} A${r2(oR)} ${r2(oR)} 0 1 0 ${r2(ocx + oR)} ${r2(ocy)}`,
    );
    x += 2 * oR;
  } else {
    const hr = oR * 1.08;
    const p = hex(ocx, ocy, hr, { pointy: false, rad: w * 0.4 });
    if (o === "hexFill") extra.unshift(`<path d="${p}" fill="${oColor}"/>`);
    strokes.push(p);
    x += 2 * hr;
  }
  x += w / 2;

  const body = `${extra.join("")}<path d="${strokes.join(" ")}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="${join}"/>`;
  return { body, width: x, height: 100 };
}

// ---------------------------------------------------------------------------
// As 24 versões
// Cada marca é desenhada num quadro 100×100. "{token}" vira cor da paleta.
// ---------------------------------------------------------------------------
const knock = (w = 3) => `stroke="{bg}" stroke-width="${w}"`;

const VERSIONS = [
  // Família 1 — símbolo + nome
  {
    id: "01",
    nome: "Mesa",
    familia: "Símbolo + nome",
    ideia: "Mesa hexagonal vista de cima com seis lugares em volta. É o encontro em si.",
    mark: () => {
      const seats = Array.from({ length: 6 }, (_, k) => {
        const a = ((30 + 60 * k) * Math.PI) / 180;
        const deg = 30 + 60 * k;
        const cx = r2(50 + 38 * Math.cos(a));
        const cy = r2(50 + 38 * Math.sin(a));
        return `<rect x="${r2(cx - 9)}" y="${r2(cy - 4)}" width="18" height="8" rx="4" fill="{ink}" transform="rotate(${deg + 90} ${cx} ${cy})"/>`;
      }).join("");
      return `<path d="${hex(50, 50, 30, { pointy: false, rad: 4 })}" fill="{honey}"/>${seats}`;
    },
  },
  {
    id: "02",
    nome: "Encontro",
    familia: "Símbolo + nome",
    ideia: "Dois favos que se cruzam. O mel fica onde os grupos se encontram.",
    mark: () =>
      `<defs><clipPath id="c02"><path d="${hex(38, 50, 30, { rad: 3 })}"/></clipPath></defs>` +
      `<path d="${hex(62, 50, 30, { rad: 3 })}" fill="{honey}" clip-path="url(#c02)"/>` +
      `<path d="${hex(38, 50, 30, { rad: 3 })} ${hex(62, 50, 30, { rad: 3 })}" fill="none" stroke="{ink}" stroke-width="6" stroke-linejoin="round"/>`,
  },
  {
    id: "03",
    nome: "Pino",
    familia: "Símbolo + nome",
    ideia: "Pino de mapa com cabeça de favo. Lugares conhecidos do grupo.",
    mark: () => {
      const p = hexPoints(50, 38, 31);
      const pin = [p[0], p[1], p[2], [50, 95], p[4], p[5]];
      return `<path d="${roundedPoly(pin, 4)}" fill="{accent}"/><path d="${hex(50, 38, 12, { rad: 2 })}" fill="{onink}"/>`;
    },
  },
  {
    id: "04",
    nome: "Conversa",
    familia: "Símbolo + nome",
    ideia: "Balão de conversa em forma de favo, com reticências de quem está digitando.",
    mark: () =>
      `<path d="M27 68 L17 92 L48 78 Z" fill="{honey}" stroke="{honey}" stroke-width="4" stroke-linejoin="round"/><path d="${hex(52, 46, 40, { pointy: false, rad: 6 })}" fill="{honey}"/>${[36, 52, 68].map((x) => `<circle cx="${x}" cy="46" r="5.5" fill="{onhoney}"/>`).join("")}`,
  },
  {
    id: "05",
    nome: "Trio",
    familia: "Símbolo + nome",
    ideia: "Três células juntas formam um grupo, e cada pessoa é uma célula.",
    mark: () => {
      const r = 21;
      const dx = (Math.sqrt(3) * r) / 2 + 1.8;
      return (
        `<path d="${hex(50, 32, r, { rad: 3 })}" fill="{honey}"/>` +
        `<path d="${hex(50 - dx, 32 + 1.5 * r + 3.1, r, { rad: 3 })}" fill="{ink}"/>` +
        `<path d="${hex(50 + dx, 32 + 1.5 * r + 3.1, r, { rad: 3 })}" fill="{accent}"/>`
      );
    },
  },
  {
    id: "06",
    nome: "Célula F",
    familia: "Símbolo + nome",
    ideia: "Um f vazado dentro de uma célula cheia. É simples e funciona como ícone de app.",
    mark: () =>
      `<path d="${hex(50, 50, 46, { rad: 8 })}" fill="{ink}"/><path d="M47 80 V38 A12 12 0 0 1 59 26 H63 M34 50 H62" fill="none" stroke="{onink}" stroke-width="10" stroke-linecap="round"/>`,
  },
  {
    id: "07",
    nome: "Seis",
    familia: "Símbolo + nome",
    ideia: "Um favo dividido em seis fatias, uma para cada amigo, em dois tons de mel.",
    mark: () => {
      const p = hexPoints(50, 50, 44, false);
      return p
        .map((v, k) => {
          const n = p[(k + 1) % 6];
          return `<path d="M50 50 L${r2(v[0])} ${r2(v[1])} L${r2(n[0])} ${r2(n[1])} Z" fill="${k % 2 ? "{amber}" : "{honey}"}" ${knock(2.5)} stroke-linejoin="round"/>`;
        })
        .join("");
    },
  },
  {
    id: "08",
    nome: "Sofá",
    familia: "Símbolo + nome",
    ideia: "O nicho hexagonal com o sofá dentro, a ideia original do projeto reduzida ao mínimo.",
    mark: () =>
      `<path d="${hex(50, 50, 44, { rad: 6 })}" fill="none" stroke="{ink}" stroke-width="6" stroke-linejoin="round"/><rect x="30" y="40" width="40" height="17" rx="6" fill="{honey}"/><rect x="26" y="55" width="48" height="13" rx="5" fill="{amber}"/><rect x="21" y="47" width="11" height="23" rx="5.5" fill="{honey}"/><rect x="68" y="47" width="11" height="23" rx="5.5" fill="{honey}"/>`,
  },
  {
    id: "09",
    nome: "Abelha geométrica",
    familia: "Símbolo + nome",
    ideia: "A abelha feita só de formas: corpo de favo listrado e duas asas redondas.",
    mark: () =>
      `<defs><clipPath id="c09"><path d="${hex(50, 60, 27, { rad: 4 })}"/></clipPath></defs><circle cx="34" cy="30" r="15" fill="{paper}" stroke="{ink}" stroke-width="5"/><circle cx="66" cy="30" r="15" fill="{paper}" stroke="{ink}" stroke-width="5"/><path d="${hex(50, 60, 27, { rad: 4 })}" fill="{honey}"/><g clip-path="url(#c09)" fill="{onhoney}"><rect x="0" y="52" width="100" height="7"/><rect x="0" y="66" width="100" height="7"/></g>`,
  },
  {
    id: "10",
    nome: "Agenda",
    familia: "Símbolo + nome",
    ideia: "Uma célula que vira calendário, com as argolas e o visto de presença confirmada.",
    mark: () =>
      `<path d="${hex(50, 56, 40, { pointy: false, rad: 6 })}" fill="{honey}"/><rect x="33" y="8" width="8" height="20" rx="4" fill="{ink}"/><rect x="59" y="8" width="8" height="20" rx="4" fill="{ink}"/><path d="M34 57 L46 68 L67 45" fill="none" stroke="{onhoney}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  {
    id: "11",
    nome: "Volta",
    familia: "Símbolo + nome",
    ideia: "A abelha fecha a volta do favo, como quem chega para completar a turma.",
    mark: () => {
      const p = hexPoints(50, 52, 36);
      const d = `M${r2(p[0][0] + 17)} ${r2(p[0][1] + 9.8)} L${r2(p[1][0])} ${r2(p[1][1])} L${r2(p[2][0])} ${r2(p[2][1])} L${r2(p[3][0])} ${r2(p[3][1])} L${r2(p[4][0])} ${r2(p[4][1])} L${r2(p[5][0])} ${r2(p[5][1])} L${r2(p[0][0] - 17)} ${r2(p[0][1] + 9.8)}`;
      return `<path d="${d}" fill="none" stroke="{ink}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${r2(p[0][0])}" cy="${r2(p[0][1] - 2)}" r="8" fill="{honey}"/>`;
    },
  },
  {
    id: "12",
    nome: "Gota",
    familia: "Símbolo + nome",
    ideia: "Gota de mel com uma célula vazada no centro.",
    mark: () =>
      `<path d="M50 6 C58 20 82 44 82 63 A32 32 0 0 1 18 63 C18 44 42 20 50 6 Z" fill="{honey}"/><path d="${hex(50, 63, 13, { rad: 2 })}" fill="{onhoney}"/>`,
  },

  // Família 2 — só o nome (logotipo)
  {
    id: "13",
    nome: "favo leve",
    familia: "Só o nome",
    ideia: "Letras de traço único e redondo. O o vira uma célula, sem nenhum outro enfeite.",
    word: { o: "hex", w: 7.5 },
    iconWord: true,
  },
  {
    id: "14",
    nome: "favo com pingo",
    familia: "Só o nome",
    ideia:
      "Traço grosso com um pingo de mel escorrendo do travessão do f, como mel pingando da colher.",
    word: { w: 12, drip: true, track: 6 },
    iconWord: true,
  },
  {
    id: "15",
    nome: "favo celular",
    familia: "Só o nome",
    ideia: "O a e o o têm miolo de favo, e o ritmo hexagonal está na própria letra.",
    word: { a: "hex", o: "hex", w: 9 },
    iconWord: true,
  },
  {
    id: "16",
    nome: "FAVO geométrico",
    familia: "Só o nome",
    ideia:
      "Caixa alta com cortes retos. O A não tem travessão e guarda uma célula de mel, e o O é um favo cheio.",
    word: { upper: true, o: "hexFill", w: 9, cap: "butt", join: "miter", track: 8 },
    iconWord: true,
  },
  {
    id: "17",
    nome: "Etiqueta",
    familia: "Só o nome",
    ideia: "O nome dentro de uma etiqueta com pontas de favo, como um selo de pote de mel.",
    custom: (pal) => {
      const wm = wordmark({ w: 8, color: pal.onink, xh: 36, base: 74, track: 6 });
      const W = wm.width + 64;
      const pts = [
        [0, 50],
        [24, 8],
        [W - 24, 8],
        [W, 50],
        [W - 24, 92],
        [24, 92],
      ];
      return {
        width: W,
        body: `<path d="${roundedPoly(pts, 6)}" fill="${pal.ink}"/><g transform="translate(32 0)">${wm.body}</g>`,
      };
    },
    iconWord: true,
  },
  {
    id: "18",
    nome: "Bloco fa/vo",
    familia: "Só o nome",
    ideia: "O nome partido em duas linhas dentro de um favo. Fica compacto, como um carimbo.",
    mark: () => {
      const wm1 = wordmarkPart("fa");
      const wm2 = wordmarkPart("vo");
      return `<path d="${hex(50, 50, 48, { rad: 7 })}" fill="{honey}"/><g transform="translate(30 11) scale(0.42)">${wm1}</g><g transform="translate(26.5 40) scale(0.42)">${wm2}</g>`;
    },
    markOnly: true,
  },

  // Família 3 — monograma / ícone de app
  {
    id: "19",
    nome: "f de favo",
    familia: "Monograma",
    ideia: "O f nasce do vértice de baixo da célula, e o travessão é a parede do favo.",
    mark: () =>
      `<path d="${hex(50, 50, 44, { rad: 5 })}" fill="none" stroke="{ink}" stroke-width="8" stroke-linejoin="round"/><path d="M50 92 V38 A13 13 0 0 1 63 25 H70" fill="none" stroke="{ink}" stroke-width="8" stroke-linecap="round"/><path d="M12 52 H72" fill="none" stroke="{honey}" stroke-width="8" stroke-linecap="round"/>`,
  },
  {
    id: "20",
    nome: "Favo cheio",
    familia: "Monograma",
    ideia: "A célula com mel pela metade. É o grupo se enchendo e serve de ícone neutro.",
    mark: () =>
      `<defs><clipPath id="c20"><path d="${hex(50, 50, 40, { rad: 4 })}"/></clipPath></defs><path d="M0 56 Q25 46 50 56 T100 56 V100 H0 Z" fill="{honey}" clip-path="url(#c20)"/><path d="${hex(50, 50, 42, { rad: 6 })}" fill="none" stroke="{ink}" stroke-width="7" stroke-linejoin="round"/>`,
  },
  {
    id: "21",
    nome: "Núcleo",
    familia: "Monograma",
    ideia: "Uma célula dentro da outra, girada 30°. Do grupo grande para o núcleo de amigos.",
    mark: () =>
      `<path d="${hex(50, 50, 46, { pointy: false, rad: 6 })}" fill="{ink}"/>` +
      `<path d="${hex(50, 50, 25, { rad: 3 })}" fill="{onink}"/>`,
  },
  {
    id: "22",
    nome: "Selo",
    familia: "Monograma",
    ideia: "Selo redondo com a frase do produto em volta e a célula com f no centro.",
    mark: () =>
      `<defs><path id="arc22" d="M13 50 A37 37 0 1 1 87 50 A37 37 0 1 1 13 50"/></defs><circle cx="50" cy="50" r="47" fill="none" stroke="{ink}" stroke-width="3"/><text font-family="ui-rounded, system-ui, sans-serif" font-size="9" font-weight="700" letter-spacing="0.2" fill="{ink}"><textPath href="#arc22" startOffset="25%" text-anchor="middle">encontros entre amigos</textPath></text><path d="${hex(50, 60, 24, { rad: 3 })}" fill="{honey}"/><path d="M48 77 V56 A7 7 0 0 1 55 49 H58 M41 62 H57" fill="none" stroke="{onhoney}" stroke-width="5" stroke-linecap="round"/>`,
  },
  {
    id: "23",
    nome: "Lugar",
    familia: "Monograma",
    ideia: "Uma célula de mel com o pino do lugar vazado. Diz de cara o que o app faz.",
    mark: () =>
      `<path d="${hex(50, 50, 46, { rad: 7 })}" fill="{honey}"/><path d="M50 80 C44 70 33 59 33 46 A17 17 0 0 1 67 46 C67 59 56 70 50 80 Z" fill="{onhoney}"/><circle cx="50" cy="46" r="6.5" fill="{honey}"/>`,
  },
  {
    id: "24",
    nome: "Rosto de abelha",
    familia: "Monograma",
    ideia: "Uma célula que sorri, com antenas. É o mascote em versão de ícone.",
    mark: () =>
      `<path d="M44 24 L36 9 M56 24 L64 9" fill="none" stroke="{ink}" stroke-width="4.5" stroke-linecap="round"/><circle cx="36" cy="9" r="5" fill="{ink}"/><circle cx="64" cy="9" r="5" fill="{ink}"/><path d="${hex(50, 58, 38, { rad: 7 })}" fill="{honey}"/><circle cx="39" cy="56" r="5" fill="{onhoney}"/><circle cx="61" cy="56" r="5" fill="{onhoney}"/><path d="M41 68 Q50 76 59 68" fill="none" stroke="{onhoney}" stroke-width="4.5" stroke-linecap="round"/>`,
  },
];

/** Pedaço do logotipo ("fa" ou "vo") para o bloco 18, em coordenadas do logotipo padrão. */
function wordmarkPart(which) {
  const full = wordmark({ w: 11, track: 5, color: "{onhoney}" });
  // Recorta via clipPath horizontal: "fa" ocupa a metade esquerda, "vo" a direita.
  const split = 99;
  const id = `wp${which}`;
  const clip =
    which === "fa"
      ? `<clipPath id="${id}"><rect x="-10" y="0" width="${split + 10}" height="120"/></clipPath>`
      : `<clipPath id="${id}"><rect x="${split}" y="0" width="200" height="120"/></clipPath>`;
  const shift = which === "fa" ? 0 : -split;
  return `<defs>${clip}</defs><g transform="translate(${shift} 0)"><g clip-path="url(#${id})">${full.body}</g></g>`;
}

// ---------------------------------------------------------------------------
// Montagem
// ---------------------------------------------------------------------------
const fill = (s, pal) => s.replace(/\{(\w+)\}/g, (_, k) => pal[k] ?? `{${k}}`);

function lockupSvg(v, pal, { bg = false } = {}) {
  let inner;
  let W;
  if (v.custom) {
    const c = v.custom(pal);
    inner = c.body;
    W = c.width;
  } else if (v.word) {
    const wm = wordmark(v.word);
    inner = wm.body;
    W = wm.width;
  } else if (v.markOnly) {
    inner = v.mark();
    W = 100;
  } else {
    const wm = wordmark({ w: 9 });
    inner = `${v.mark()}<g transform="translate(118 2)">${wm.body}</g>`;
    W = 118 + wm.width;
  }
  const H = 100;
  const vb = `-6 -6 ${r2(W + 12)} ${H + 12}`;
  const back = bg
    ? `<rect x="-6" y="-6" width="${r2(W + 12)}" height="${H + 12}" fill="${pal.bg}"/>`
    : "";
  return fill(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="Favo">${back}${inner}</svg>`,
    pal,
  );
}

/** Ícone de app: quadrado arredondado com a marca (ou a letra f do logotipo). */
function iconSvg(v, pal) {
  let inner;
  if (v.iconWord) {
    const wm = wordmark({ ...v.word, w: (v.word?.w ?? 9) * 1.5, upper: v.word?.upper });
    // Só a primeira letra: recorta a faixa inicial.
    const cut = v.word?.upper ? 40 : 32;
    inner = `<defs><clipPath id="ic${v.id}"><rect x="-10" y="-10" width="${cut + 14}" height="130"/></clipPath></defs><g transform="translate(${v.word?.upper ? 22 : 30} 4)"><g clip-path="url(#ic${v.id})">${wm.body}</g></g>`;
  } else {
    inner = `<g transform="translate(14 14) scale(0.72)">${v.mark()}</g>`;
  }
  return fill(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="Ícone Favo"><rect width="100" height="100" rx="22" fill="{bg}"/>${inner}</svg>`,
    pal,
  );
}

function card(v) {
  const variants = ["mel", "noite", "umacor"]
    .map(
      (k) =>
        `<figure class="var var-${k}"><div class="art">${lockupSvg(v, PALETTES[k])}</div><figcaption>${PALETTES[k].label}</figcaption></figure>`,
    )
    .join("");
  const icons = [64, 32, 16]
    .map(
      (s) =>
        `<div class="ico" style="width:${s}px;height:${s}px">${iconSvg(v, PALETTES.creme)}</div>`,
    )
    .join("");
  const iconsDark = [64, 32, 16]
    .map(
      (s) =>
        `<div class="ico" style="width:${s}px;height:${s}px">${iconSvg(v, PALETTES.noite)}</div>`,
    )
    .join("");
  return `<article class="card" id="v${v.id}">
  <header><h2><span class="num">${v.id}</span> ${v.nome}</h2><p>${v.ideia}</p></header>
  <div class="hero">${lockupSvg(v, PALETTES.creme)}</div>
  <div class="vars">${variants}</div>
  <div class="icons"><span>Ícone 64, 32 e 16 px</span>${icons}${iconsDark}</div>
</article>`;
}

const CSS = `
:root{color-scheme:light;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#1D1308;background:#F3E7CC}
*{box-sizing:border-box}body{margin:0;padding:40px 32px 64px}
.top{max-width:1360px;margin:0 auto 28px}
.top h1{font:800 34px/1.1 ui-rounded,system-ui,sans-serif;margin:0 0 10px}
.top p{max-width:72ch;margin:0 0 8px;line-height:1.5;color:#38230C}
.fam{max-width:1360px;margin:36px auto 14px;font:800 22px/1.2 ui-rounded,system-ui,sans-serif}
.grid{max-width:1360px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(400px,1fr));gap:20px}
.card{background:#FFF8E6;border:1px solid #E3C88F;border-radius:18px;padding:20px;display:flex;flex-direction:column;gap:14px}
.card h2{margin:0;font:800 19px/1.2 ui-rounded,system-ui,sans-serif}
.num{display:inline-block;min-width:2.2em;color:#8C4B00}
.card header p{margin:6px 0 0;font-size:14px;line-height:1.45;color:#38230C;max-width:60ch}
.hero{height:132px;display:flex;align-items:center;justify-content:center;padding:8px}
.hero svg{height:110px;width:100%}
.vars{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.var{margin:0;border-radius:12px;padding:10px 8px 6px;display:flex;flex-direction:column;align-items:center;gap:6px}
.var .art{height:46px;width:100%;display:flex;align-items:center}
.var svg{height:44px;width:100%}
.var figcaption{font-size:11px;opacity:.85}
.var-mel{background:#D4942A;color:#1D1308}.var-noite{background:#2B1A08;color:#FFF1D2}.var-umacor{background:#fff;color:#000;border:1px solid #E3C88F}
.icons{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;font-size:12px;color:#38230C}
.icons span{width:100%}
.ico svg{width:100%;height:100%;display:block}
`;

function page(title, intro, groups) {
  const body = groups
    .map(
      ([fam, list]) =>
        `<h2 class="fam">${fam}</h2><section class="grid">${list.map(card).join("")}</section>`,
    )
    .join("");
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${CSS}</style></head><body><div class="top"><h1>${title}</h1>${intro}</div>${body}</body></html>`;
}

// ---------------------------------------------------------------------------
// Saída
// ---------------------------------------------------------------------------
const svgDir = join(OUT, "svg");
mkdirSync(svgDir, { recursive: true });
for (const v of VERSIONS) {
  const slug = `${v.id}-${v.nome
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}`;
  writeFileSync(join(svgDir, `${slug}.svg`), lockupSvg(v, PALETTES.creme));
  writeFileSync(join(svgDir, `${slug}-noite.svg`), lockupSvg(v, PALETTES.noite, { bg: true }));
  writeFileSync(join(svgDir, `${slug}-icone.svg`), iconSvg(v, PALETTES.creme));
}

const FAMILIES = ["Símbolo + nome", "Só o nome", "Monograma"];
const groups = FAMILIES.map((f) => [f, VERSIONS.filter((v) => v.familia === f)]);
const intro =
  "<p>Rodada 3 (issue #40): 24 versões autorais desenhadas a partir de princípios de construção de logo. Um logo identifica, a simplicidade é o meio, há um único ponto focal, ele precisa ler em 16, 32 e 64 px e funcionar numa cor só, e vem num kit com o logo completo e o ícone.</p><p>Cada cartão mostra a versão principal sobre creme, as variantes sobre mel escuro, mel noturno e em uma cor só, e o ícone de app nos tamanhos reais.</p>";
writeFileSync(join(OUT, "index.html"), page("Favo — rodada 3 de logos", intro, groups));

// Pranchas menores (8 versões cada) para capturas legíveis.
for (let i = 0; i < 3; i++) {
  const list = VERSIONS.slice(i * 8, i * 8 + 8);
  writeFileSync(
    join(OUT, `prancha-${i + 1}.html`),
    page(`Favo — logos ${list[0].id} a ${list.at(-1).id}`, "", [["", list]]),
  );
}
console.log(`ok: ${VERSIONS.length} versões`);
