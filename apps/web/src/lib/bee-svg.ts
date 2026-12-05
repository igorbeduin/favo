const SVG_NS = "http://www.w3.org/2000/svg";

function el(tag: string, attrs: Record<string, string>): SVGElement {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, v);
  }
  return node;
}

/**
 * Monta ilustrações SVG seguras (sem innerHTML — Invariante 7) de abelhinhas
 * em nichos hexagonais para cada preset da Linha B (Colmeia Ilustrativa Interativa).
 */
export function createBeeNicheSvg(preset: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 96 96");
  svg.setAttribute("width", "68");
  svg.setAttribute("height", "68");
  svg.setAttribute("aria-hidden", "true");

  // Fundo hexagonal do nicho
  svg.append(
    el("polygon", {
      points: "48,4 88,26 88,70 48,92 8,70 8,26",
      fill: "var(--favo-amber-soft)",
      stroke: "var(--favo-amber)",
      "stroke-width": "2.5",
    }),
  );

  // Elemento do cenário por atividade
  if (preset === "magic") {
    svg.append(
      el("rect", {
        x: "26",
        y: "24",
        width: "16",
        height: "24",
        rx: "2.5",
        fill: "var(--favo-surface)",
        stroke: "var(--favo-ink)",
        "stroke-width": "2",
        transform: "rotate(-10 34 36)",
      }),
      el("rect", {
        x: "50",
        y: "25",
        width: "16",
        height: "24",
        rx: "2.5",
        fill: "var(--favo-honey-fill)",
        stroke: "var(--favo-ink)",
        "stroke-width": "2",
        transform: "rotate(10 58 37)",
      }),
    );
  } else if (preset === "board_games") {
    svg.append(
      el("rect", {
        x: "32",
        y: "22",
        width: "32",
        height: "26",
        rx: "5",
        fill: "var(--favo-surface)",
        stroke: "var(--favo-ink)",
        "stroke-width": "2",
      }),
      el("circle", { cx: "40", cy: "30", r: "2.5", fill: "var(--favo-ink)" }),
      el("circle", { cx: "56", cy: "30", r: "2.5", fill: "var(--favo-ink)" }),
      el("circle", { cx: "48", cy: "35", r: "2.5", fill: "var(--favo-amber)" }),
      el("circle", { cx: "40", cy: "40", r: "2.5", fill: "var(--favo-ink)" }),
      el("circle", { cx: "56", cy: "40", r: "2.5", fill: "var(--favo-ink)" }),
    );
  } else if (preset === "book_club") {
    svg.append(
      el("path", {
        d: "M26 30 Q37 24 48 30 Q59 24 70 30 L70 49 Q59 44 48 49 Q37 44 26 49 Z",
        fill: "var(--favo-surface)",
        stroke: "var(--favo-ink)",
        "stroke-width": "2",
      }),
      el("line", {
        x1: "48",
        y1: "30",
        x2: "48",
        y2: "49",
        stroke: "var(--favo-amber)",
        "stroke-width": "2",
      }),
    );
  } else if (preset === "cinema") {
    svg.append(
      el("rect", {
        x: "26",
        y: "22",
        width: "44",
        height: "24",
        rx: "4",
        fill: "var(--favo-ink)",
      }),
      el("polygon", { points: "43,28 56,34 43,40", fill: "var(--favo-honey-fill)" }),
    );
  } else if (preset === "bars") {
    svg.append(
      el("rect", {
        x: "36",
        y: "24",
        width: "18",
        height: "24",
        rx: "3",
        fill: "var(--favo-honey-fill)",
        stroke: "var(--favo-ink)",
        "stroke-width": "2",
      }),
      el("path", {
        d: "M54 29 H59 Q63 29 63 35 Q63 41 59 41 H54",
        fill: "none",
        stroke: "var(--favo-ink)",
        "stroke-width": "2",
      }),
    );
  } else if (preset === "sports" || preset === "esports") {
    svg.append(
      el("circle", {
        cx: "48",
        cy: "35",
        r: "13",
        fill: "var(--favo-surface)",
        stroke: "var(--favo-ink)",
        "stroke-width": "2",
      }),
      el("path", {
        d: "M38 28 Q48 35 38 42 M58 28 Q48 35 58 42",
        fill: "none",
        stroke: "var(--favo-amber)",
        "stroke-width": "2",
      }),
    );
  } else {
    // Sofá / nicho acolhedor padrão (custom, picnic, birthday_event, meetings)
    svg.append(
      el("rect", {
        x: "28",
        y: "30",
        width: "40",
        height: "16",
        rx: "6",
        fill: "var(--favo-surface)",
        stroke: "var(--favo-ink)",
        "stroke-width": "2",
      }),
    );
  }

  // Abelhinha estilizada descansando/atuando no nicho
  svg.append(
    el("ellipse", {
      cx: "42",
      cy: "58",
      rx: "6",
      ry: "4",
      fill: "var(--favo-surface)",
      stroke: "var(--favo-ink)",
      "stroke-width": "1.6",
    }),
    el("ellipse", {
      cx: "54",
      cy: "58",
      rx: "6",
      ry: "4",
      fill: "var(--favo-surface)",
      stroke: "var(--favo-ink)",
      "stroke-width": "1.6",
    }),
    el("ellipse", {
      cx: "48",
      cy: "68",
      rx: "15",
      ry: "9.5",
      fill: "var(--favo-honey-fill)",
      stroke: "var(--favo-ink)",
      "stroke-width": "2",
    }),
    el("line", {
      x1: "43",
      y1: "59",
      x2: "43",
      y2: "77",
      stroke: "var(--favo-ink)",
      "stroke-width": "2.4",
    }),
    el("line", {
      x1: "51",
      y1: "59",
      x2: "51",
      y2: "77",
      stroke: "var(--favo-ink)",
      "stroke-width": "2.4",
    }),
    el("circle", { cx: "58", cy: "66", r: "1.6", fill: "var(--favo-ink)" }),
  );

  return svg;
}
