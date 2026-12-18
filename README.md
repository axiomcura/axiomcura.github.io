# axiomcura.github.io

Personal website for Erik Serrano, built with HTML, TypeScript and Tailwind CSS and served by GitHub Pages.

## Update content

Edit [`data/site.json`](data/site.json) and push. No build is needed for content changes.

- `profile`: headline, introduction, portrait and CV link
- `works`: the papers in the work gallery. Authors are written `Family, Given`; citations are generated from these fields
- `toolkit`: the "Which tool fits your data?" list. `work` is the `id` of an entry in `works`
- `gallery`: pictures with captions and alternative text
- `about`, `focusAreas`, `skills`, `education`, `contact`

## Write a post for The AxiomTimes

The blog lives at [`blog.html`](blog.html). Posts are Markdown files in [`blogs/`](blogs/). To publish one:

1. Add `blogs/my-post.md`. Image and link paths are relative to the site root, for example `images/media/spheroid-imaging.webp`.
2. Add an entry to [`blogs/posts.json`](blogs/posts.json): `file`, `title`, `date` (`YYYY-MM-DD`), `summary`, an optional `section` (the small red label above the headline), and an optional cover picture: `image` (a path such as `images/blog/my-post.webp`, best at 16:9) with `imageAlt`, its description for screen readers.
3. Optional: add an animation by putting one of these on its own line in the Markdown:
   - `<div data-animation="scan"></div>`: a microscope images a 96-well plate, well by well, and hits light up
   - `<div data-animation="plate"></div>`: the home page's plate animation, where wells regroup into clusters

   New animations are functions in [`src/blog.ts`](src/blog.ts), listed in `ANIMATIONS`; they need `npm run build`.
4. Push. The newest post leads the front page. A post's address is `blog.html?post=my-post`.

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
