import { readFile } from "node:fs/promises";
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { experimental_getFontFileURL, fontData } from "astro:assets";
import satori from "satori";
import sharp from "sharp";
import { dataGroup, longDate, plural, RISK_LABELS } from "@/lib/format";
import { getRegistry, worst } from "@/lib/registry";

interface Card {
  title: string;
  /** Line above the title: the name stands out, the note does not. */
  name?: string;
  note?: string;
  /** Line below the title. */
  text?: string;
  /** Colour of the fallen tile and, with `badge`, of the risk label. */
  level: number;
  badge?: string;
  chips?: string[];
  status?: string;
}

export async function getStaticPaths() {
  const { leaks, entities } = await getRegistry();
  const pages = await getCollection("pages");
  const cards: Record<string, Card> = {
    site: {
      title: "Registo público de fugas de dados em Portugal",
      text: "O que aconteceu, que dados estão em causa e o que deve fazer",
      level: 3,
    },
    entidades: {
      title: "Entidades com fugas no registo",
      text: "Empresas e organismos, de A a Z",
      level: 2,
    },
  };
  for (const { id, data } of pages)
    cards[id] = { title: data.heading, text: data.intro, level: 2 };
  for (const l of leaks)
    cards[l.id] = {
      title: l.title,
      name: l.entity.name,
      note: longDate(l.date),
      level: l.level,
      badge: `Risco ${l.riskLabel.toLowerCase()}`,
      chips: [...l.data.sensitive, ...l.data.other].slice(0, 4),
      status: l.status,
    };
  for (const e of entities) {
    const { level } = worst(e.leaks);
    const exposed = new Set(e.leaks.flatMap((l) => l.exposed.map(dataGroup)));
    cards[`entidade-${e.id}`] = {
      title: e.name,
      name: `${plural(e.leaks.length, "fuga")} no registo`,
      note: e.sector,
      level,
      badge: `Risco ${RISK_LABELS[level].toLowerCase()}`,
      chips: exposed.size
        ? [...exposed].slice(0, 4)
        : ["Dados por especificar"],
    };
  }
  return Object.entries(cards).map(([id, props]) => ({
    params: { id },
    props,
  }));
}

// Same drawings as TileSymbols.astro, which cannot be used outside a page.
const WALL_COLORS = ["#bccdb9", "#d8d0c2", "#dda45c", "#b8493a"];
const corners = [
  [0, 0],
  [100, 0],
  [0, 100],
  [100, 100],
];
const whole =
  [
    [31, "#1d3f8f"],
    [21, "#a9bde6"],
    [10, "#f4f7fc"],
  ]
    .map(([r, c]) =>
      corners
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`)
        .join(""),
    )
    .join("") +
  '<path fill="#6f8fd0" d="M50 0Q61 14 50 29Q39 14 50 0ZM50 100Q61 86 50 71Q39 86 50 100ZM0 50Q14 39 29 50Q14 61 0 50ZM100 50Q86 39 71 50Q86 61 100 50Z"/><path fill="none" stroke="#1d3f8f" stroke-width="2.5" d="M50 13L87 50L50 87L13 50Z"/><circle cx="50" cy="50" r="22" fill="#fff" stroke="#1d3f8f" stroke-width="2.5"/>';
const fallen =
  '<path fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="3" d="M-4 24Q26 15 52 24T104 21M-4 43Q24 35 50 43T104 40M-4 62Q28 54 54 62T104 59M-4 81Q24 73 50 81T104 78"/><path fill="#000" fill-opacity=".22" d="M0 0h100v7L70 6L44 9L9 7L7 42L9 70L6 100H0Z"/>';
/** Eight tiles in a row, the sixth one fallen. */
const strip = (level: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="150"><rect width="1200" height="150" fill="#cfd5e2"/>${Array.from(
    { length: 8 },
    (_, i) =>
      `<svg x="${i * 150 + 1}" y="1" width="148" height="148" viewBox="0 0 100 100"><rect width="100" height="100" fill="${i === 5 ? WALL_COLORS[level] : "#f4f7fc"}"/>${i === 5 ? fallen : whole}</svg>`,
  ).join("")}</svg>`;

/** Same colours as the labels in global.css. */
const BADGES = [
  ["#e6f0e8", "#2f5a3b"],
  ["#efeade", "#5c4f33"],
  ["#f3b765", "#3d1f00"],
  ["#a8321f", "#fff"],
];

const DASHED = { border: "2px dashed #6f7b98", color: "#4a5470" };

const box = (style: object, ...children: unknown[]) => ({
  type: "div",
  props: {
    style: { boxSizing: "border-box", display: "flex", ...style },
    children,
  },
});
const label = (style: object, ...children: unknown[]) =>
  box(
    {
      alignItems: "center",
      height: 54,
      padding: "0 18px",
      border: "2px solid transparent",
      borderRadius: 8,
      fontSize: 28,
      ...style,
    },
    ...children,
  );
const bars = (level: number, color: string) =>
  box(
    { alignItems: "flex-end", height: 26, marginRight: 14 },
    ...[40, 60, 80, 100].map((height, i) =>
      box({
        width: 7,
        height: `${height}%`,
        marginRight: 3,
        background: color,
        opacity: i > level ? 0.25 : 1,
      }),
    ),
  );

function draw(c: Card) {
  const [background, color] = BADGES[c.level];
  return box(
    {
      flexDirection: "column",
      justifyContent: "space-between",
      width: "100%",
      height: "100%",
      padding: "40px 64px 48px",
      color: "#14213d",
      fontFamily: "Public Sans",
    },
    box(
      { flexDirection: "column" },
      c.name &&
        box(
          { flexWrap: "wrap", alignItems: "baseline", marginBottom: 14 },
          box(
            {
              marginRight: 20,
              fontSize: 36,
              fontWeight: 600,
              color: "#1d3f8f",
            },
            c.name,
          ),
          box({ fontSize: 28, color: "#4a5470" }, c.note),
        ),
      box(
        {
          fontFamily: "Newsreader",
          fontSize: c.title.length > 45 ? 64 : 88,
          textWrap: "balance",
          lineHeight: 1.1,
        },
        c.title,
      ),
    ),
    c.text
      ? box({ fontSize: 32, lineHeight: 1.35, color: "#4a5470" }, c.text)
      : box(
          { flexWrap: "wrap", gap: 12 },
          label(
            { background, color, fontWeight: 600 },
            bars(c.level, color),
            c.badge,
          ),
          ...(c.chips ?? []).map((x) => label({ background: "#e9eef8" }, x)),
          c.status && label(DASHED, c.status),
        ),
  );
}

/** Site icon and name, over the first three tiles. */
const brand = box(
  {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "100%",
    paddingLeft: 92,
    background: "#fff",
    color: "#14213d",
    fontFamily: "Public Sans",
    fontSize: 38,
    fontWeight: 600,
  },
  "fugadedados.pt",
);

const loadFont = async (
  variable: "--font-og-title" | "--font-og-text",
  weight: 400 | 500 | 600,
  origin: URL,
) => {
  const path = fontData[variable].find((f) => f.weight === String(weight))
    ?.src[0]?.url;
  if (!path) throw new Error(`No ${weight} font file for ${variable}`);
  return (await fetch(experimental_getFontFileURL(path, origin))).arrayBuffer();
};

export const GET: APIRoute<Card> = async ({ props, url }) => {
  const sans = { name: "Public Sans" };
  const fonts = [
    {
      name: "Newsreader",
      weight: 500,
      data: await loadFont("--font-og-title", 500, url),
    },
    { ...sans, weight: 400, data: await loadFont("--font-og-text", 400, url) },
    { ...sans, weight: 600, data: await loadFont("--font-og-text", 600, url) },
  ] satisfies Parameters<typeof satori>[1]["fonts"];
  const render = async (node: unknown, width: number, height: number) =>
    Buffer.from(
      await satori(node as Parameters<typeof satori>[0], {
        width,
        height,
        fonts,
      }),
    );
  const icon = await sharp(await readFile("public/apple-touch-icon.png"))
    .resize(76)
    .toBuffer();
  const png = await sharp({
    create: { width: 1200, height: 630, channels: 3, background: "#fff" },
  })
    .composite([
      { input: Buffer.from(strip(props.level)), top: 0, left: 0 },
      { input: await render(brand, 450, 148), top: 1, left: 0 },
      { input: icon, top: 37, left: 36 },
      { input: await render(draw(props), 1200, 480), top: 150, left: 0 },
    ])
    .png({ palette: true })
    .toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
};
