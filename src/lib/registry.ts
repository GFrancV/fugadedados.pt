import { getCollection } from "astro:content";
import { DATA, RISK_IDS, RISK_LABELS, today, toList } from "@/lib/format";

export type Registry = Awaited<ReturnType<typeof load>>;
export type Leak = Registry["leaks"][number];
export type Entity = Registry["entities"][number];

/** What may still be unknown about a leak. The labels are also the values of the filter. */
export const GAPS = {
  data: "Que dados",
  people: "Quantas pessoas",
  when: "Quando aconteceu",
  supplier: "Que fornecedor",
};

async function load() {
  const [docs, entityDocs, originDocs, [meta]] = await Promise.all([
    getCollection("leaks"),
    getCollection("entities"),
    getCollection("origins"),
    getCollection("registry"),
  ]);
  const entityById = new Map(entityDocs.map((e) => [e.data.id, e.data]));
  const originById = new Map(originDocs.map((o) => [o.data.id, o.data]));
  const { lastReviewed } = meta.data;

  // The schema validates each record; these are the rules that cross fields or records.
  const errors: string[] = [];
  for (const { id, data: l } of docs) {
    const check = (ok: boolean, message: string) =>
      ok || errors.push(`${id}: ${message}`);
    const level = RISK_IDS.indexOf(l.risk);
    check(
      id === `${l.entity}-${l.date}`,
      `the file must be named ${l.entity}-${l.date}.md`,
    );
    check(entityById.has(l.entity), `unknown entity "${l.entity}"`);
    check(
      !l.origin || originById.has(l.origin),
      `unknown origin "${l.origin}"`,
    );
    const data = [...l.exposed, ...l.possible];
    check(
      new Set(data).size === data.length,
      "the same data is listed more than once",
    );
    check(
      !data.length === !!l.unknown,
      "needs either exposed data or `unknown`, not both",
    );
    for (const x of data)
      check(level >= DATA[x].level, `risk "${l.risk}" is too low for "${x}"`);
    check(
      l.reviewed >= l.date && (!l.reviewAgain || l.reviewAgain > l.reviewed),
      "review dates out of order",
    );
    check(
      l.date <= l.added && l.added <= l.reviewed,
      "`added` must be between the public notice and the last review",
    );
    check(
      (l.incidentDate ?? "") <= (l.detectedDate ?? l.date) &&
        (l.detectedDate ?? "") <= l.date,
      "incident, detection and public notice out of order",
    );
    check(
      l.confirmed || (!!l.reviewAgain && l.title.includes("por confirmar")),
      'unconfirmed leaks need reviewAgain and "por confirmar" in the title',
    );
    check(
      l.reviewed <= lastReviewed,
      `reviewed after the registry (${lastReviewed}): update registry.json`,
    );
    if (l.reviewAgain && l.reviewAgain <= today())
      console.warn(`⚠ ${id} was due for review on ${l.reviewAgain}`);
  }
  if (lastReviewed > today())
    errors.push(
      `registry.json: lastReviewed (${lastReviewed}) is in the future`,
    );
  for (const id of entityById.keys())
    if (!docs.some((d) => d.data.entity === id))
      errors.push(`${id}: entity without leaks`);
  if (errors.length) throw new Error(`Invalid registry:\n${errors.join("\n")}`);

  const leaks = docs
    .map((doc) => {
      const l = doc.data;
      const level = RISK_IDS.indexOf(l.risk);
      const labels = (ids: typeof l.exposed) => ids.map((x) => DATA[x].label);
      const sensitive = labels(l.exposed.filter((x) => DATA[x].level >= 2));
      const other = labels(l.exposed.filter((x) => DATA[x].level < 2));
      const possible = labels(l.possible);
      const known = [...sensitive, ...other];
      return {
        ...l,
        id: doc.id,
        doc,
        entity: entityById.get(l.entity)!,
        origin: l.origin ? originById.get(l.origin)! : undefined,
        url: `/fuga/${doc.id}/`,
        level,
        riskLabel: RISK_LABELS[level],
        gaps: [
          l.unknown && GAPS.data,
          !l.affected && GAPS.people,
          !l.incidentDate && !l.events.some((e) => e.incident) && GAPS.when,
          l.unnamedSupplier && GAPS.supplier,
        ].filter((g) => !!g) as string[],
        data: { sensitive, other, possible },
        summary: known.length
          ? toList(known.slice(0, 3))
          : "Dados por especificar",
        status: !l.confirmed
          ? "Não confirmada pela entidade"
          : l.unknown || possible.length
            ? "Alcance por confirmar"
            : "",
        /** Why something is still open, in one sentence. */
        doubt: !l.confirmed
          ? "Não confirmada pela entidade: só a imprensa noticiou o caso."
          : l.unknown
            ? "Alcance por confirmar: ainda não se sabe ao certo que dados foram expostos."
            : possible.length
              ? `Alcance por confirmar: pode incluir também ${toList(possible, true)}.`
              : "",
      };
    })
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        a.entity.name.localeCompare(b.entity.name, "pt"),
    );

  const entities = [...entityById.values()]
    .map((e) => ({
      ...e,
      url: `/entidade/${e.id}/`,
      leaks: leaks.filter((l) => l.entity.id === e.id),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt"));

  return { leaks, entities, lastReviewed };
}

let cache: Promise<Registry> | undefined;
/** The validated registry. In development it is always reloaded, to pick up edits. */
export const getRegistry = () =>
  import.meta.env.DEV ? load() : (cache ??= load());

export const worst = <T extends { level: number }>(leaks: T[]) =>
  leaks.reduce((a, b) => (b.level > a.level ? b : a));
