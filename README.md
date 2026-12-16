# axiomcura.github.io

Personal website for Erik Serrano, built with HTML, TypeScript and Tailwind CSS and served by GitHub Pages.

## Update content

Edit [`data/site.json`](data/site.json) and push. No build is needed for content changes.

- `profile`: headline, introduction, portrait and CV link
- `works`: the papers in the work gallery. Authors are written `Family, Given`; citations are generated from these fields
- `toolkit`: the "Which tool fits your data?" list. `work` is the `id` of an entry in `works`
- `gallery`: pictures with captions and alternative text
- `about`, `focusAreas`, `skills`, `education`, `contact`

Section headings and the search and social media description are in [`index.html`](index.html).

## Change the design

Install [Node.js](https://nodejs.org) once, then:

```bash
npm install
npm run build
```

The build checks `data/site.json`, then compiles `src/` into `dist/`. **Commit `dist/`**: GitHub Pages serves it as is and does not run the build.

- [`src/styles.css`](src/styles.css): colors, typography and animations
- [`src/main.ts`](src/main.ts): page sections, dialogs and interactions
- [`src/plate.ts`](src/plate.ts): the animated well plate

## Preview locally

```bash
npm run serve
```

Then open <http://127.0.0.1:8000>.
