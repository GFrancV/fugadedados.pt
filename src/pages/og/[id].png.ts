import { readFile } from "node:fs/promises";
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { experimental_getFontFileURL, fontData } from "astro:assets";
import satori from "satori";
import sharp from "sharp";
import { longDate, MONTHS, plural, RISK_LABELS } from "@/lib/format";
import { getRegistry, worst } from "@/lib/registry";

interface Tile {
  label?: string;
  /** Fallen when it has a level. */
  level?: number;
}
interface Card {
  title: string;
  /** Right side of the header. */
  note?: string;
  /** Line above the title. */
  name?: string;
  /** Line below the title, for cards without a risk. */
  text?: string;
  tiles: Tile[];
  level?: number;
  sensitive?: string[];
  other?: string[];
  /** Replaces the data when it is unknown or unconfirmed. */
  status?: string;
}

/** Twelve tiles with the eighth one fallen, as in the page of a leak. */
const oneFallen = (level: number, label?: string): Tile[] =>
  Array.from({ length: 12 }, (_, i) => (i === 7 ? { level, label } : {}));

export async function getStaticPaths() {
  const { leaks, entities } = await getRegistry();
  const pages = await getCollection("pages");
  const cards: Record<string, Card> = {
    site: {
      title: "Registo público de fugas de dados em Portugal",
      text: "O que aconteceu, que dados estão em causa e o que deve fazer",
      tiles: oneFallen(3),
    },
    entidades: {
      title: "Entidades com fugas no registo",
      text: "Empresas e organismos, de A a Z",
      tiles: oneFallen(2),
    },
    impunidade: {
      title: "Perder os dados de alguém quase nunca tem consequências",
      text: "Em 2025: 472 processos por violação de dados, 2 coimas",
      tiles: oneFallen(3),
    },
    manifesto: {
      title: "Quem guarda os nossos dados tem de responder por eles",
      text: "Cinco exigências às empresas, ao Estado e ao Parlamento",
      tiles: oneFallen(3),
    },
  };
  for (const { id, data } of pages)
    cards[id] = { title: data.heading, text: data.intro, tiles: oneFallen(2) };
  for (const l of leaks)
    cards[l.id] = {
      title: l.title,
      name: l.entity.name,
      note: longDate(l.date),
      tiles: oneFallen(l.level, String(+l.date.slice(8))),
      level: l.level,
      ...l.data,
      status: !l.confirmed
        ? l.status
        : l.unknown && "Ainda não se sabe que dados saíram",
    };
  for (const e of entities) {
    const { level } = worst(e.leaks);
    const year = e.leaks[0].date.slice(0, 4);
    const unique = (kind: "sensitive" | "other") => [
      ...new Set(e.leaks.flatMap((l) => l.data[kind])),
    ];
    const known = e.leaks.some((l) => l.confirmed && !l.unknown);
    cards[`entidade-${e.id}`] = {
      title: e.name,
      name: `${plural(e.leaks.length, "fuga")} no registo`,
      note: e.sector,
      tiles: MONTHS.map((m, i) => {
        const month = `${year}-${String(i + 1).padStart(2, "0")}`;
        const inMonth = e.leaks.filter((l) => l.date.startsWith(month));
        return {
          label: m.slice(0, 3),
          level: inMonth.length ? worst(inMonth).level : undefined,
        };
      }),
      level,
      sensitive: unique("sensitive"),
      other: unique("other"),
      status: known
        ? undefined
        : e.leaks.every((l) => !l.confirmed)
          ? "Não confirmada pela entidade"
          : "Ainda não se sabe que dados saíram",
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
  '<path fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="3" d="M-4 24Q26 15 52 24T104 21M-4 43Q24 35 50 43T104 40M-4 62Q28 54 54 62T104 59M-4 81Q24 73 50 81T104 78"/><path fill="#000" fill-opacity=".22" d="M0 0h100v7L70 6L44 9L9 7L7 42L9 70L6 100H0Z"/><path fill="#f4f7fc" d="M100 100V72L89 80L84 91L70 100Z"/><path fill="#1d3f8f" d="M100 100V83L92 88L88 100Z"/>';
const strip = (tiles: Tile[]) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="102"><rect width="1200" height="102" fill="#cfd5e2"/>${tiles
    .map(({ level, label }, i) => {
      const down = level !== undefined;
      const month = !down && label;
      return `<svg x="${i * 100 + 1}" y="2" width="98" height="98" viewBox="0 0 100 100"><rect width="100" height="100" fill="${down ? WALL_COLORS[level] : "#f4f7fc"}"/>${down ? fallen : whole}${month ? '<circle cx="50" cy="50" r="28" fill="#fff" stroke="#1d3f8f" stroke-width="2.5"/>' : ""}</svg>`;
    })
    .join("")}</svg>`;

/** Same colours as the labels in global.css. */
const BADGES = [
  ["#e6f0e8", "#2f5a3b"],
  ["#efeade", "#5c4f33"],
  ["#f3b765", "#3d1f00"],
  ["#a8321f", "#fff"],
];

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
const bars = (level: number, color: string, scale = 1) =>
  box(
    { alignItems: "flex-end", height: 26 * scale },
    ...[40, 60, 80, 100].map((height, i) =>
      box({
        width: 7 * scale,
        height: `${height}%`,
        marginRight: i < 3 ? 3 * scale : 0,
        background: color,
        opacity: i > level ? 0.25 : 1,
      }),
    ),
  );

/** Text over the strip: the day or the months. */
const stripLabels = (tiles: Tile[]) =>
  box(
    { width: "100%", height: "100%", fontFamily: "Public Sans" },
    ...tiles.map(({ label, level }) => {
      const color =
        level === undefined ? "#1d3f8f" : level === 3 ? "#fff" : "#1b1a17";
      return box(
        {
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          width: 100,
          color,
          fontSize: level === undefined ? 23 : 28,
          fontWeight: 600,
          lineHeight: 1.1,
        },
        label,
        level !== undefined &&
          box({ marginTop: label ? 6 : 0 }, bars(level, color, 0.8)),
      );
    }),
  );

const header = (note?: string) =>
  box(
    {
      alignItems: "center",
      justifyContent: "space-between",
      width: "100%",
      height: "100%",
      padding: "0 64px 0 156px",
      color: "#14213d",
      fontFamily: "Public Sans",
      fontSize: 38,
      fontWeight: 600,
    },
    "fugadedados.pt",
    note && box({ fontSize: 28, fontWeight: 400, color: "#4a5470" }, note),
  );

/** As many labels as fit in one line. The text cannot be measured, so its width is estimated. */
function chips({ level = 0, sensitive = [], other = [] }: Card) {
  let room = 1072 - 95 - `Risco ${RISK_LABELS[level]}`.length * 13;
  const all = [
    ...sensitive.map((text) => ({ text, key: true })),
    ...other.map((text) => ({ text, key: false })),
  ];
  const shown = all.filter((c, i) => {
    const last = i === all.length - 1;
    room -= 50 + c.text.length * (c.key ? 14.5 : 14);
    return room > (last ? 0 : 130);
  });
  return [
    ...shown.map((c) =>
      c.key
        ? label({ background: "#c9d6f0", fontWeight: 600 }, c.text)
        : label({ background: "#e9eef8" }, c.text),
    ),
    shown.length < all.length && muted(`e mais ${all.length - shown.length}`),
  ];
}
const muted = (text: string) =>
  box(
    { alignItems: "center", marginLeft: 6, fontSize: 28, color: "#4a5470" },
    text,
  );

const FOOT = { paddingTop: 22, borderTop: "3px solid #14213d" };

function draw(c: Card) {
  const [background, color] = BADGES[c.level ?? 0];
  return box(
    {
      flexDirection: "column",
      justifyContent: "space-between",
      width: "100%",
      height: "100%",
      padding: "32px 64px 40px",
      color: "#14213d",
      fontFamily: "Public Sans",
    },
    box(
      { flexDirection: "column" },
      c.name &&
        box(
          {
            marginBottom: 8,
            fontSize: 34,
            fontWeight: 600,
            color: "#1d3f8f",
          },
          c.name,
        ),
      box(
        {
          fontFamily: "Newsreader",
          fontSize: c.title.length > 45 ? 62 : 84,
          textWrap: "balance",
          lineHeight: 1.08,
        },
        c.title,
      ),
    ),
    c.text
      ? box(
          { ...FOOT, fontSize: 30, lineHeight: 1.35, color: "#4a5470" },
          c.text,
        )
      : box(
          { ...FOOT, gap: 12 },
          label(
            { gap: 14, background, color, fontWeight: 600 },
            bars(c.level ?? 0, color),
            `Risco ${RISK_LABELS[c.level ?? 0].toLowerCase()}`,
          ),
          ...(c.status ? [muted(c.status)] : chips(c)),
        ),
  );
}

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
      { input: await render(header(props.note), 1200, 112), top: 0, left: 0 },
      { input: icon, top: 18, left: 64 },
      { input: Buffer.from(strip(props.tiles)), top: 112, left: 0 },
      {
        input: await render(stripLabels(props.tiles), 1200, 102),
        top: 112,
        left: 0,
      },
      { input: await render(draw(props), 1200, 416), top: 214, left: 0 },
    ])
    .png({ palette: true })
    .toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
};
