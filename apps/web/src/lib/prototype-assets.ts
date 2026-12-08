export type IdentityKey = "mel-petroleo" | "ocre-ameixa" | "ambar-floresta" | "colmeia-noturna";

export interface IdentityMeta {
  key: IdentityKey;
  name: string;
  tagline: string;
  primaryHex: string;
  honeyHex: string;
  accentHex: string;
  bgHex: string;
}

export const IDENTITIES: readonly IdentityMeta[] = [
  {
    key: "mel-petroleo",
    name: "Mel & Petróleo",
    tagline: "Marfim quente, amarelo queimado e azul-petróleo profundo",
    primaryHex: "#A66000",
    honeyHex: "#E5A01D",
    accentHex: "#0F4C5C",
    bgHex: "#FCF9F2",
  },
  {
    key: "ocre-ameixa",
    name: "Ocre & Ameixa",
    tagline: "Editorial urbano, ocre mel e contraste em ameixa profunda",
    primaryHex: "#9E5A00",
    honeyHex: "#E8A825",
    accentHex: "#4A1942",
    bgHex: "#FAF6F3",
  },
  {
    key: "ambar-floresta",
    name: "Âmbar & Floresta",
    tagline: "Colmeia botânica orgânica, mel dourado e verde-floresta",
    primaryHex: "#9C5B04",
    honeyHex: "#DF9E18",
    accentHex: "#1B4D3E",
    bgHex: "#F6F7F1",
  },
  {
    key: "colmeia-noturna",
    name: "Colmeia Noturna",
    tagline: "Escuro acolhedor, mel luminoso e azul cobalto suave",
    primaryHex: "#F0B032",
    honeyHex: "#D98A12",
    accentHex: "#6EA8FE",
    bgHex: "#15120E",
  },
];

export type GroupIconKey =
  | "hive"
  | "cards"
  | "dice"
  | "cinema"
  | "book"
  | "drink"
  | "sport"
  | "esports"
  | "picnic"
  | "party";

export interface GroupIconDef {
  key: GroupIconKey;
  label: string;
}

export const GROUP_ICONS: readonly GroupIconDef[] = [
  { key: "hive", label: "Colmeia" },
  { key: "cards", label: "Magic" },
  { key: "dice", label: "Tabuleiro" },
  { key: "cinema", label: "Cinema" },
  { key: "book", label: "Livro" },
  { key: "drink", label: "Bar" },
  { key: "sport", label: "Esporte" },
  { key: "esports", label: "E-sports" },
  { key: "picnic", label: "Piquenique" },
  { key: "party", label: "Festa" },
];

export type CoverKey =
  | "colmeia-mel"
  | "mesa-jogos"
  | "noite-cinema"
  | "cafe-leitura"
  | "brinde-bar"
  | "parque-sol";

export interface CoverDef {
  key: CoverKey;
  label: string;
  bg: string;
  accentA: string;
  accentB: string;
}

export const GROUP_COVERS: readonly CoverDef[] = [
  {
    key: "colmeia-mel",
    label: "Favos de mel",
    bg: "#FCE8B2",
    accentA: "#D48806",
    accentB: "#0F4C5C",
  },
  {
    key: "mesa-jogos",
    label: "Mesa de jogos",
    bg: "#F9E2AE",
    accentA: "#B86B00",
    accentB: "#4A1942",
  },
  {
    key: "noite-cinema",
    label: "Sessão noturna",
    bg: "#261E18",
    accentA: "#F0B032",
    accentB: "#6EA8FE",
  },
  {
    key: "cafe-leitura",
    label: "Café & leitura",
    bg: "#F3E9D2",
    accentA: "#A66000",
    accentB: "#1B4D3E",
  },
  {
    key: "brinde-bar",
    label: "Mesa de bar",
    bg: "#FBE5BA",
    accentA: "#C47608",
    accentB: "#2D3A4B",
  },
  {
    key: "parque-sol",
    label: "Parque ao sol",
    bg: "#EAF0DF",
    accentA: "#D99216",
    accentB: "#1B4D3E",
  },
];

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

export function createGroupIconSvg(key: GroupIconKey, size = 26): SVGSVGElement {
  const svg = svgEl("svg", {
    viewBox: "0 0 32 32",
    width: size,
    height: size,
    "aria-hidden": "true",
    fill: "none",
  });

  const stroke = {
    stroke: "currentColor",
    "stroke-width": 2,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  };

  switch (key) {
    case "cards":
      svg.append(
        svgEl("rect", { x: 6, y: 6, width: 12, height: 17, rx: 2, ...stroke }),
        svgEl("rect", {
          x: 14,
          y: 9,
          width: 12,
          height: 17,
          rx: 2,
          fill: "var(--p-honey-soft)",
          ...stroke,
        }),
        svgEl("polygon", { points: "20,14 23,17.5 20,21 17,17.5", fill: "currentColor" }),
      );
      break;
    case "dice":
      svg.append(
        svgEl("rect", { x: 6, y: 6, width: 20, height: 20, rx: 4, ...stroke }),
        svgEl("circle", { cx: 11.5, cy: 11.5, r: 1.7, fill: "currentColor" }),
        svgEl("circle", { cx: 20.5, cy: 11.5, r: 1.7, fill: "currentColor" }),
        svgEl("circle", { cx: 16, cy: 16, r: 1.7, fill: "currentColor" }),
        svgEl("circle", { cx: 11.5, cy: 20.5, r: 1.7, fill: "currentColor" }),
        svgEl("circle", { cx: 20.5, cy: 20.5, r: 1.7, fill: "currentColor" }),
      );
      break;
    case "cinema":
      svg.append(
        svgEl("rect", { x: 4, y: 7, width: 24, height: 18, rx: 3, ...stroke }),
        svgEl("polygon", { points: "13,12 21,16 13,20", fill: "currentColor" }),
      );
      break;
    case "book":
      svg.append(
        svgEl("path", {
          d: "M5 8c3-1.5 7-1.5 11 1 4-2.5 8-2.5 11-1v16c-3-1.5-7-1.5-11 1-4-2.5-8-2.5-11-1V8Z",
          ...stroke,
        }),
        svgEl("line", { x1: 16, y1: 9, x2: 16, y2: 25, ...stroke }),
      );
      break;
    case "drink":
      svg.append(
        svgEl("path", { d: "M8 10h12v11a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V10Z", ...stroke }),
        svgEl("path", { d: "M20 12h3a2.5 2.5 0 0 1 0 5h-3", ...stroke }),
        svgEl("path", { d: "M9 10c0-2 2-3 4-2.5 1-1.5 4-1.5 5 0 1.5 0 2 1 2 2.5", ...stroke }),
      );
      break;
    case "sport":
      svg.append(
        svgEl("circle", { cx: 16, cy: 16, r: 10.5, ...stroke }),
        svgEl("path", {
          d: "M9 9c3.5 3.5 3.5 10.5 0 14M23 9c-3.5 3.5-3.5 10.5 0 14M6 16h20",
          ...stroke,
        }),
      );
      break;
    case "esports":
      svg.append(
        svgEl("rect", { x: 4, y: 10, width: 24, height: 13, rx: 6, ...stroke }),
        svgEl("line", { x1: 11, y1: 14, x2: 11, y2: 19, ...stroke }),
        svgEl("line", { x1: 8.5, y1: 16.5, x2: 13.5, y2: 16.5, ...stroke }),
        svgEl("circle", { cx: 21, cy: 15, r: 1.3, fill: "currentColor" }),
        svgEl("circle", { cx: 23.5, cy: 17.5, r: 1.3, fill: "currentColor" }),
      );
      break;
    case "picnic":
      svg.append(
        svgEl("path", { d: "M6 15h20l-2.5 10h-15L6 15Z", ...stroke }),
        svgEl("path", { d: "M10 15l6-8 6 8", ...stroke }),
        svgEl("line", { x1: 12, y1: 19, x2: 20, y2: 19, ...stroke }),
      );
      break;
    case "party":
      svg.append(
        svgEl("polygon", { points: "6,25 13,9 23,19", ...stroke }),
        svgEl("circle", { cx: 22, cy: 8, r: 2, fill: "currentColor" }),
        svgEl("circle", { cx: 26, cy: 13, r: 1.4, fill: "currentColor" }),
        svgEl("circle", { cx: 16, cy: 6, r: 1.4, fill: "currentColor" }),
      );
      break;
    default:
      svg.append(
        svgEl("polygon", { points: "16,4 26,10 26,22 16,28 6,22 6,10", ...stroke }),
        svgEl("polygon", {
          points: "16,10 21,13 21,19 16,22 11,19 11,13",
          fill: "currentColor",
          opacity: 0.25,
        }),
        svgEl("circle", { cx: 16, cy: 16, r: 2.5, fill: "currentColor" }),
      );
      break;
  }
  return svg;
}

export function createCoverSvg(key: CoverKey, height = 74): SVGSVGElement {
  const def = GROUP_COVERS.find((c) => c.key === key) ?? GROUP_COVERS[0];
  const svg = svgEl("svg", {
    viewBox: "0 0 360 120",
    width: "100%",
    height,
    preserveAspectRatio: "xMidYMid slice",
    "aria-hidden": "true",
  });

  svg.append(svgEl("rect", { x: 0, y: 0, width: 360, height: 120, fill: def.bg }));

  // Padrão geométrico hexagonal autoral (colmeia artesanal, zero imagem de IA)
  const hexes = [
    [42, 32],
    [106, 68],
    [172, 26],
    [238, 72],
    [304, 34],
    [336, 94],
  ];
  for (const [cx, cy] of hexes) {
    const pts = Array.from({ length: 6 }, (_, i) => {
      const angle = (Math.PI / 3) * i - Math.PI / 6;
      return `${(cx + 28 * Math.cos(angle)).toFixed(1)},${(cy + 28 * Math.sin(angle)).toFixed(1)}`;
    }).join(" ");
    svg.append(
      svgEl("polygon", {
        points: pts,
        fill: def.accentA,
        "fill-opacity": 0.18,
        stroke: def.accentB,
        "stroke-opacity": 0.28,
        "stroke-width": 1.6,
      }),
    );
  }

  // Faixa de destaque em cor auxiliar de contraste
  svg.append(
    svgEl("circle", { cx: 312, cy: 62, r: 34, fill: def.accentB, "fill-opacity": 0.16 }),
    svgEl("circle", { cx: 56, cy: 96, r: 24, fill: def.accentA, "fill-opacity": 0.26 }),
  );
  return svg;
}

export function createGoogleIconSvg(): SVGSVGElement {
  const svg = svgEl("svg", { viewBox: "0 0 24 24", width: 20, height: 20, "aria-hidden": "true" });
  svg.append(
    svgEl("path", {
      fill: "#EA4335",
      d: "M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12S6.6 21.8 12 21.8c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12Z",
    }),
    svgEl("path", {
      fill: "#34A853",
      d: "M3.4 7.5 6.6 9.8C7.5 7.6 9.6 6 12 6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2c-3.8 0-7.1 2.2-8.6 5.3Z",
    }),
    svgEl("path", {
      fill: "#FBBC05",
      d: "M12 21.8c2.6 0 4.8-.9 6.4-2.4l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2l-3.2 2.5c1.5 3.2 4.8 5.5 8.9 5.5Z",
    }),
    svgEl("path", {
      fill: "#4285F4",
      d: "M21.5 13.2H12v-3h9.4c.1.5.2 1 .2 1.7 0 2.5-.9 5.4-3.2 7.5l-3-2.4c1.3-.9 2.1-2.3 2.3-3.8Z",
    }),
  );
  return svg;
}
