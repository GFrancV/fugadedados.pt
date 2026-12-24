import type { APIRoute } from "astro";
import { experimental_getFontFileURL, fontData } from "astro:assets";
import satori from "satori";
import sharp from "sharp";
import { longDate } from "@/lib/format";
import { getRegistry } from "@/lib/registry";

const SITE = {
  title: "Registo público de fugas de dados em Portugal",
  kicker: "fugadedados.pt",
  detail: "O que aconteceu, que dados estão em causa e o que deve fazer",
  level: 3,
};
type Card = typeof SITE;

export async function getStaticPaths() {
  const { leaks } = await getRegistry();
  return [
    { params: { id: "site" }, props: SITE },
    ...leaks.map((l) => ({
      params: { id: l.id },
      props: {
        title: l.title,
        kicker: `${l.entity.name}, ${longDate(l.date)}`,
        detail: `Risco ${l.riskLabel.toLowerCase()}. ${l.status || l.summary}`,
        level: l.level,
      },
    })),
  ];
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

const loadFont = async (
  variable: "--font-og-title" | "--font-og-text",
  origin: URL,
) => {
  const path = fontData[variable][0]?.src[0]?.url;
  if (!path) throw new Error(`No font file for ${variable}`);
  return (await fetch(experimental_getFontFileURL(path, origin))).arrayBuffer();
};

export const GET: APIRoute<Card> = async ({ props, url }) => {
  const line = (children: string, style: object) => ({
    type: "div",
    props: { children, style },
  });
  const card = {
    type: "div",
    props: {
      style: {
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: "48px 64px",
        color: "#14213d",
        fontFamily: "Public Sans",
        fontSize: 30,
      },
      children: [
        line(props.kicker, { color: "#1d3f8f" }),
        line(props.title, {
          fontFamily: "Newsreader",
          fontSize: 64,
          lineHeight: 1.1,
        }),
        line(props.detail, { color: "#4a5470" }),
      ],
    },
  };
  const svg = await satori(card as Parameters<typeof satori>[0], {
    width: 1200,
    height: 480,
    fonts: [
      {
        name: "Newsreader",
        data: await loadFont("--font-og-title", url),
        weight: 500,
      },
      {
        name: "Public Sans",
        data: await loadFont("--font-og-text", url),
        weight: 600,
      },
    ],
  });
  const png = await sharp({
    create: { width: 1200, height: 630, channels: 3, background: "#fff" },
  })
    .composite([
      { input: Buffer.from(strip(props.level)), top: 0, left: 0 },
      { input: Buffer.from(svg), top: 150, left: 0 },
    ])
    .png({ palette: true })
    .toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
};
