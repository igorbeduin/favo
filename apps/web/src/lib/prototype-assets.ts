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

export type GroupIconKey = "cards" | "hive" | "bee" | "table" | "drink";

export interface GroupIconDef {
  key: GroupIconKey;
  label: string;
}

export const GROUP_ICONS: readonly GroupIconDef[] = [
  { key: "cards", label: "Cartas" },
  { key: "hive", label: "Colmeia" },
  { key: "bee", label: "Abelhas" },
  { key: "table", label: "Mesa hex" },
  { key: "drink", label: "Lanche" },
];

export type CoverKey = "sofa-cartas" | "mesa-colmeia" | "noite-favo" | "conversa-favo";

export interface CoverDef {
  key: CoverKey;
  label: string;
}

export const GROUP_COVERS: readonly CoverDef[] = [
  { key: "sofa-cartas", label: "Sofá de cartas" },
  { key: "mesa-colmeia", label: "Mesa hexagonal" },
  { key: "noite-favo", label: "Sessão noturna" },
  { key: "conversa-favo", label: "Bate-papo no favo" },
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

export function cloneHiveScene(sceneId: string): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "hive-scene-wrap";
  const tpl = document.getElementById(`scene-${sceneId}`) as HTMLTemplateElement | null;
  if (tpl) {
    wrap.append(tpl.content.cloneNode(true));
  }
  return wrap;
}

export function createCoverSvg(key: CoverKey, height = 126): HTMLElement {
  const tpl = document.getElementById(`scene-cover-${key}`) as HTMLTemplateElement | null;
  const fallback = document.getElementById("scene-cover-sofa-cartas") as HTMLTemplateElement | null;
  const src = tpl ?? fallback;
  const box = document.createElement("div");
  box.style.width = "100%";
  box.style.height = `${height}px`;
  box.style.overflow = "hidden";
  if (src) {
    box.append(src.content.cloneNode(true));
  }
  return box;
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
    case "bee":
      svg.append(
        svgEl("ellipse", {
          cx: 13,
          cy: 10,
          rx: 4.5,
          ry: 3,
          fill: "var(--p-honey-soft)",
          ...stroke,
        }),
        svgEl("ellipse", {
          cx: 19,
          cy: 10,
          rx: 4.5,
          ry: 3,
          fill: "var(--p-honey-soft)",
          ...stroke,
        }),
        svgEl("ellipse", {
          cx: 16,
          cy: 18,
          rx: 8,
          ry: 6.2,
          fill: "var(--p-honey-soft)",
          ...stroke,
        }),
        svgEl("line", { x1: 13, y1: 12.5, x2: 13, y2: 23.5, ...stroke }),
        svgEl("line", { x1: 17, y1: 12, x2: 17, y2: 24, ...stroke }),
        svgEl("circle", { cx: 21, cy: 17, r: 1.2, fill: "currentColor" }),
      );
      break;
    case "table":
      svg.append(
        svgEl("polygon", {
          points: "16,5 25,10 25,22 16,27 7,22 7,10",
          fill: "var(--p-honey-soft)",
          ...stroke,
        }),
        svgEl("rect", { x: 12.5, y: 11.5, width: 7, height: 9, rx: 1.5, ...stroke }),
      );
      break;
    case "drink":
      svg.append(
        svgEl("path", { d: "M9 10h12v11a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V10Z", ...stroke }),
        svgEl("path", { d: "M21 12h3a2.5 2.5 0 0 1 0 5h-3", ...stroke }),
        svgEl("line", { x1: 15, y1: 10, x2: 18, y2: 5, ...stroke }),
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
