// No Astro imports here: this module also runs in the browser.
export const EMAIL = "gfrancv@hotmail.com";
export const REPO = "https://github.com/GFrancV/fugadedados.pt";

/** From lowest to highest: the position is the level. */
export const RISK_IDS = ["low", "medium", "high", "critical"] as const;
export const RISK_LABELS = ["Baixo", "Médio", "Alto", "Muito alto"];

/**
 * Every kind of exposed data. `level` is the lowest risk it implies: from 2 up it is shown first, as
 * sensitive. `as` groups close kinds in the filter and in the numbers.
 */
export const DATA = {
  health: { label: "Dados de saúde", level: 3 },
  pregnancy: { label: "Gravidez", level: 3, as: "Dados de saúde" },
  "due-date": {
    label: "Data prevista do parto",
    level: 3,
    as: "Dados de saúde",
  },
  "blood-type": { label: "Grupo sanguíneo", level: 3, as: "Dados de saúde" },
  card: { label: "Cartão bancário", level: 3 },
  "id-document": { label: "Documento de identificação", level: 2 },
  "citizen-card": {
    label: "Cartão de cidadão",
    level: 2,
    as: "Documento de identificação",
  },
  "driving-licence": {
    label: "Carta de condução",
    level: 2,
    as: "Documento de identificação",
  },
  nif: { label: "NIF", level: 2 },
  iban: { label: "IBAN", level: 2 },
  "social-security": { label: "N.º da segurança social", level: 2 },
  "health-number": { label: "N.º de utente", level: 2 },
  password: { label: "Palavra-passe", level: 2 },
  "hashed-password": {
    label: "Palavra-passe protegida",
    level: 2,
    as: "Palavra-passe",
  },
  "student-records": { label: "Informação reservada de alunos", level: 2 },
  name: { label: "Nome", level: 1 },
  identification: { label: "Identificação", level: 1 },
  contact: { label: "Contacto", level: 1 },
  phone: { label: "Telefone", level: 1 },
  address: { label: "Morada", level: 1 },
  "birth-date": { label: "Data de nascimento", level: 1 },
  "marital-status": { label: "Estado civil", level: 1 },
  photo: { label: "Fotografia", level: 1 },
  "health-scheme": { label: "Subsistema de saúde", level: 1 },
  guardians: { label: "Dados dos encarregados", level: 1 },
  "student-number": { label: "N.º de estudante", level: 1 },
  username: { label: "Nome de utilizador", level: 1 },
  company: { label: "Empresa", level: 1 },
  messages: { label: "Mensagens", level: 1 },
  "support-requests": { label: "Pedidos de suporte", level: 1 },
  order: { label: "Encomenda", level: 1 },
  purchases: { label: "Compras", level: 1 },
  "tracking-code": { label: "Código de envio", level: 1 },
  "pass-usage": { label: "Utilização do passe", level: 1 },
  email: { label: "Email", level: 0 },
} as const satisfies Record<
  string,
  { label: string; level: number; as?: string }
>;
export type DataId = keyof typeof DATA;
/** The name used in the filter and in the numbers. */
export const dataGroup = (id: DataId): string => {
  const kind: { label: string; as?: string } = DATA[id];
  return kind.as ?? kind.label;
};

/** What each level means, from highest to lowest. */
export const RISK_HELP: [level: number, text: string][] = [
  [3, "Dados de saúde, ou de cartões se permitirem pagamentos fraudulentos."],
  [
    2,
    "Documentos de identidade, NIF, dados bancários, faturas ou palavras-passe.",
  ],
  [1, "Contacto ou perfil, ou dados ainda por especificar."],
  [0, "Só o email."],
];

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

/** "NIF, telefone e email". Only acronyms keep their capitals, and the first word unless `inSentence`. */
export const toList = (labels: string[], inSentence = false) =>
  new Intl.ListFormat("pt").format(
    labels.map((l, i) =>
      (i === 0 && !inSentence) || /^\p{Lu}{2}/u.test(l)
        ? l
        : l[0].toLowerCase() + l.slice(1),
    ),
  );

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
