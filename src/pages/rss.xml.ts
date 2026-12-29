import type { APIRoute } from "astro";
import { longDate, toList } from "@/lib/format";
import { getRegistry } from "@/lib/registry";

const escape = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export const GET: APIRoute = async ({ site }) => {
  const { leaks } = await getRegistry();
  const items = leaks
    // Stable: leaks added the same day keep the registry order, latest notice first.
    .toSorted((a, b) => b.added.localeCompare(a.added))
    .map((l) => {
      const url = new URL(l.url, site).href;
      const known = [...l.data.sensitive, ...l.data.other];
      const data = known.length ? toList(known) : "Dados por especificar";
      return `<item>
<title>${escape(l.title)}</title>
<link>${url}</link>
<guid isPermaLink="true">${url}</guid>
<pubDate>${new Date(`${l.added}T12:00:00Z`).toUTCString()}</pubDate>
<description>${escape(`${l.entity.name} · Risco ${l.riskLabel.toLowerCase()}. ${data}. Aviso público: ${longDate(l.date)}.${l.status && ` ${l.status}.`}`)}</description>
</item>`;
    });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>fugadedados.pt</title>
<link>${new URL("/", site).href}</link>
<description>Fugas de dados em Portugal, à medida que entram no registo.</description>
<language>pt-PT</language>
<atom:link href="${new URL("/rss.xml", site).href}" rel="self" type="application/rss+xml" />
${items.join("\n")}
</channel>
</rss>
`;
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
