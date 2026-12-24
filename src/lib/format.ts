// No Astro imports here: this module also runs in the browser.
export const EMAIL = "gfrancv@hotmail.com";
export const REPO = "https://github.com/GFrancV/fugadedados.pt";

/** From lowest to highest: the position is the level. */
export const RISK_IDS = ["low", "medium", "high", "critical"] as const;
export const RISK_LABELS = ["Baixo", "Médio", "Alto", "Muito alto"];

/** Each kind of exposed data, with the lowest risk level it implies. */
export const EXPOSED = {
  contact: { label: "Contacto", minLevel: 1 },
  nif: { label: "NIF", minLevel: 2 },
  "id-document": { label: "Documento de identidade", minLevel: 2 },
  iban: { label: "IBAN", minLevel: 2 },
  password: { label: "Palavra-passe", minLevel: 2 },
  health: { label: "Saúde", minLevel: 3 },
  card: { label: "Cartão", minLevel: 3 },
} as const;
export type ExposedId = keyof typeof EXPOSED;

export const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

const parts = (iso: string) =>
  iso.split("-").map(Number) as [number, number, number];
/** 12 de novembro de 2026 */
export const longDate = (iso: string) => {
  const [y, m, d] = parts(iso);
  return `${d} de ${MONTHS[m - 1]} de ${y}`;
};
/** 12 nov 2026 */
export const shortDate = (iso: string) => {
  const [y, m, d] = parts(iso);
  return `${d} ${MONTHS[m - 1].slice(0, 3)} ${y}`;
};
export const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1);
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

/** For searching regardless of accents and case. */
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** Today in Portugal, as YYYY-MM-DD. */
export const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Lisbon" });

export const mailto = (subject: string) =>
  `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`;
