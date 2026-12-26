# fugadedados.pt

Public registry of data leaks affecting people in Portugal: what happened, what data was exposed and what to do about it. Inspired by [brechas.es](https://github.com/midudev/brechas.es).

Static site built with [Astro](https://astro.build) and Tailwind CSS. No cookies, no analytics, no server code.

## Development

Requires Node 22.23+ and pnpm.

```sh
pnpm install
pnpm dev
```

| Command | What it does |
| --- | --- |
| `pnpm build` | Validates the data and writes the site to `dist/` |
| `pnpm preview` | Serves `dist/` locally |
| `pnpm release` | Builds with the full registry and deploys to Cloudflare |

## Data

This repository only holds a sample, in `src/content/sample`. The full registry lives in a private repository, `fugadedados-dados`, cloned next to this one. When it is there it is used automatically; set `SAMPLE=1` to ignore it. `pnpm release` fails without it, so the sample can never go live by mistake.

Both have the same layout:

| Path | Contents |
| --- | --- |
| `leaks/<entity>-<date>.md` | One leak per file: facts in the body, everything else in the frontmatter |
| `entities.json` | Companies and public bodies |
| `origins.json` | Suppliers where a leak started |
| `registry.json` | `lastReviewed`: the last day someone looked for new cases. Changed by hand |

`src/content.config.ts` defines the fields and `src/lib/registry.ts` the rules between them, such as the lowest risk each kind of data implies. The kinds of data and their names are listed in `DATA`, in `src/lib/format.ts`. The build stops when any of them is broken.

Code and documentation are in English. Site texts and content are in European Portuguese.

## License

The code is under the [MIT license](LICENSE). It does not cover the texts and data of the leak records, nor the brands and news they mention.
