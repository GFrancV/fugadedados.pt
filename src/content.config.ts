import { existsSync } from "node:fs";
import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "astro/zod";
import { DATA, type DataId, RISK_IDS } from "@/lib/format";

// The full registry lives in a private repository next to this one. Without it, the public sample is used.
const PRIVATE_DATA = "../fugadedados-dados/data";
const hasPrivateData = existsSync(PRIVATE_DATA);
if (
  import.meta.env.MODE === "release" &&
  (!hasPrivateData || process.env.SAMPLE)
) {
  throw new Error(
    `Release aborted: it needs ${PRIVATE_DATA}. Otherwise only the sample would go live.`,
  );
}
const base =
  hasPrivateData && !process.env.SAMPLE ? PRIVATE_DATA : "src/content/sample";

// YAML may parse unquoted dates as Date objects.
const day = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v),
  z.iso.date(),
);
const text = z.string().trim().min(1);
const dataIds = z.array(z.enum(Object.keys(DATA) as [DataId, ...DataId[]]));

const leaks = defineCollection({
  loader: glob({ base: `${base}/leaks`, pattern: "*.md" }),
  schema: z.strictObject({
    entity: text,
    /** Day of the public notice. */
    date: day,
    risk: z.enum(RISK_IDS),
    /** The entity or an authority confirms the incident, even if the affected data is still unknown. */
    confirmed: z.boolean(),
    title: text,
    exposed: dataIds,
    /** Mentioned by some source, but not certain. */
    possible: dataIds.default([]),
    /** Shown below each group of data. */
    notes: z
      .strictObject({
        sensitive: text.optional(),
        other: text.optional(),
        possible: text.optional(),
      })
      .default({}),
    /** Why the exposed data is not known. Only for leaks without any. */
    unknown: text.optional(),
    /** Only when a source states the figure as certain. */
    affected: text.regex(/\d/, "needs a figure: use affectedNote").optional(),
    /** What is known about the number of people, when there is no total or it needs explaining. */
    affectedNote: text.optional(),
    /** Heading for `response`, when it is not the entity's. */
    responseTitle: text.default("Resposta da entidade"),
    response: text,
    advice: z.array(text).min(1),
    incidentDate: day.optional(),
    detectedDate: day.optional(),
    /** Day the affected people were told. */
    noticeDate: day.optional(),
    /** More dates for the timeline. One on a known date replaces its standard text. */
    events: z
      .array(
        z.strictObject({
          date: day,
          /** Shown instead of the date, for periods. */
          when: text.optional(),
          /** The period is when the incident happened. Only without `incidentDate`. */
          incident: z.literal(true).optional(),
          text,
        }),
      )
      .default([]),
    origin: text.optional(),
    unnamedSupplier: z.boolean().default(false),
    sources: z
      .array(
        z.strictObject({
          title: text,
          url: z.url({ protocol: /^https$/ }).optional(),
        }),
      )
      .min(1),
    /** Day the record entered the registry. Never changes: it dates the RSS entry. */
    added: day,
    reviewed: day,
    /** When to come back to a case that is still unclear. */
    reviewAgain: day.optional(),
  }),
});

const entities = defineCollection({
  loader: file(`${base}/entities.json`),
  schema: z.strictObject({
    id: z.string().regex(/^[a-z0-9]+$/),
    name: text,
    /** Other words people may search for. */
    aliases: z.array(text).default([]),
    sector: text,
    ownership: z.enum(["state-company", "public-body"]).nullable(),
    psi20Group: text.nullable(),
    privacyEmail: z.email().nullable(),
  }),
});

const origins = defineCollection({
  loader: file(`${base}/origins.json`),
  schema: z.strictObject({ id: text, name: text, description: text }),
});

const registry = defineCollection({
  loader: file(`${base}/registry.json`),
  schema: z.object({ lastReviewed: day }),
});

const pages = defineCollection({
  loader: glob({ base: "src/content/pages", pattern: "*.{md,mdx}" }),
  schema: z.object({
    title: text,
    heading: text,
    intro: text,
    updated: day.optional(),
  }),
});

export const collections = { leaks, entities, origins, registry, pages };
