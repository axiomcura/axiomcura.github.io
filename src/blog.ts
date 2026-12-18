// The AxiomTimes: lists blogs/posts.json on the front page, or renders one Markdown post with ?post=<file name without .md>.
interface Post { file: string; title: string; date: string; section?: string; summary: string; image?: string; imageAlt?: string }

import { setupPlate } from './plate.js';

// Typed as string so TypeScript does not try to resolve the URL as a local module.
const MARKED: string = 'https://cdn.jsdelivr.net/npm/marked@15.0.12/lib/marked.esm.js';

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...children: (Node | string)[]) {
    const element = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, value));
    element.append(...children);
    return element;
}

const slug = (post: Post) => post.file.replace(/\.md$/, '');
const longDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const kicker = (post: Post) => h('p', { class: 'font-sans text-xs font-bold tracking-[0.18em] text-newsred uppercase' }, post.section ?? 'Image-based profiling');
const dateline = (post: Post, extra = '') => h('p', { class: 'mt-3 font-sans text-sm text-newsink/60' }, `By Erik Serrano · ${longDate(post.date)}${extra}`);
const cover = (post: Post, className: string) =>
    h('img', { src: post.image!, alt: post.imageAlt ?? '', loading: 'lazy', class: `w-full rounded-lg object-cover ${className}` });

// Each story is one link, so the picture, headline and summary are all clickable.
function story(post: Post, lead: boolean) {
    const picture = post.image ? [h('div', { class: 'overflow-hidden rounded-lg' },
        cover(post, `transition duration-700 ease-out group-hover:scale-[1.03] aspect-video`))] : [];
    return h('a', { href: `?post=${slug(post)}`, class: `group grid grid-cols-[minmax(0,1fr)] content-start gap-6 ${lead && post.image ? 'items-center md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:gap-10' : ''}` },
        ...picture,
        h('div', {},
            kicker(post),
            h(lead ? 'h2' : 'h3', { class: `mt-3 font-bold tracking-tight text-balance group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4 ${lead ? 'text-[clamp(2.2rem,4.5vw,3.75rem)] leading-[1.05]' : 'text-2xl leading-tight'}` }, post.title),
            h('p', { class: `mt-4 leading-relaxed text-newsink/80 ${lead ? 'text-xl' : 'text-lg'}` }, post.summary),
            dateline(post)));
}

function frontPage(posts: Post[]) {
    if (!posts.length) return [h('p', { class: 'py-20 text-center text-2xl italic' }, 'No stories yet. The presses are warming up.')];
    const [lead, ...rest] = posts;
    return [story(lead, true),
        ...(rest.length ? [h('h2', { class: 'mt-16 border-t border-newsink pt-3 font-sans text-xs font-bold tracking-[0.18em] uppercase' }, 'More stories'),
            h('div', { class: 'mt-8 grid gap-12 sm:grid-cols-2 lg:grid-cols-3' }, ...rest.map((post) => story(post, false)))] : [])];
}

/* Animations a post embeds with <div data-animation="name"></div> on its own line in the Markdown. */
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const WELL = 'aspect-square rounded-full bg-newsink/10 transition duration-300';
const WELL_COLORS = { control: 'bg-steel', hit: 'bg-newsred scale-110', none: 'bg-newsink/30' };
const swatch = (color: string, label: string) => h('span', { class: 'flex items-center gap-1.5' }, h('span', { class: `size-3 rounded-full ${color}` }), label);

// A microscope (the square) images a 96-well plate in a snake path; controls sit in the edge columns, a few wells are hits.
function scan(root: HTMLElement) {
    const rows = 8, columns = 12;
    const kinds = Array.from({ length: rows * columns }, (_, i) =>
        i % columns === 0 || i % columns === columns - 1 ? 'control' : (i * 37) % 13 === 0 ? 'hit' : 'none') as (keyof typeof WELL_COLORS)[];
    const wells = kinds.map(() => h('span', { class: WELL }));
    const cursor = h('span', { class: 'pointer-events-none absolute rounded-sm border-2 border-newsink transition-[left,top] duration-100 ease-linear', 'aria-hidden': 'true' });
    const status = h('span', {});
    const order = Array.from({ length: rows }, (_, r) => Array.from({ length: columns }, (_, c) => r * columns + (r % 2 ? columns - 1 - c : c))).flat();
    const hits = kinds.filter((kind) => kind === 'hit').length;
    root.replaceChildren(h('figure', { class: 'my-10 rounded-lg bg-white p-4 ring-1 ring-newsink/10 sm:p-6', role: 'img', 'aria-label': `Animation of a microscope imaging a 96-well plate well by well. Control wells are blue and ${hits} hit wells light up red.` },
        h('div', { class: 'relative grid grid-cols-12 gap-1.5 sm:gap-2' }, ...wells, cursor),
        h('figcaption', { class: 'mt-4 flex flex-wrap items-center justify-between gap-3 font-sans text-sm text-newsink/70' },
            h('span', { class: 'flex flex-wrap gap-4' }, swatch('bg-steel', 'Control'), swatch('bg-newsink/30', 'No effect'), swatch('bg-newsred', 'Hit')), status)));

    const show = (i: number) => wells[i]!.className = `${WELL} ${WELL_COLORS[kinds[i]!]}`;
    if (reducedMotion) {
        order.forEach(show);
        cursor.hidden = true;
        status.textContent = `96 wells · ${hits} hits`;
        return;
    }
    let step = 0;
    const tick = () => {
        if (step === order.length) return void setTimeout(() => {
            wells.forEach((well) => (well.className = WELL));
            step = 0;
            tick();
        }, 2500);
        const i = order[step++]!;
        const well = wells[i]!;
        Object.assign(cursor.style, { left: `${well.offsetLeft - 3}px`, top: `${well.offsetTop - 3}px`, width: `${well.offsetWidth + 6}px`, height: `${well.offsetHeight + 6}px` });
        show(i);
        status.textContent = `Imaged ${step} of 96 wells · ${order.slice(0, step).filter((j) => kinds[j] === 'hit').length} hits`;
        setTimeout(tick, 110);
    };
    setTimeout(tick, 600); // Starts once the article is on the page, so the wells have positions.
}

// The home page's plate animation: wells regroup into one cluster per perturbation.
function plate(root: HTMLElement) {
    const canvas = h('canvas', { class: 'aspect-[3/2] w-full', role: 'img', 'aria-label': 'Animation of a 384-well plate whose wells regroup into one cluster per perturbation around the DMSO controls, each shown with a microscope crop of a typical cell.' });
    const pause = h('button', { class: 'toggle border border-paper/30 hover:border-paper', type: 'button' }, 'Pause');
    const views = (['plate', 'profiles'] as const).map((view, i) =>
        h('button', { class: 'toggle', type: 'button', 'data-view': view, 'aria-pressed': String(!i) }, view === 'plate' ? 'Plate' : 'Profiles'));
    root.replaceChildren(h('figure', { class: 'my-10 rounded-lg bg-deep p-4 font-sans text-paper sm:p-6' }, canvas,
        h('figcaption', { class: 'mt-4 flex flex-wrap items-center gap-2 text-sm' }, pause, h('span', { class: 'flex rounded-full bg-ink/40 p-1', role: 'group', 'aria-label': 'Choose a view' }, ...views))));
    setupPlate(canvas, views, pause, reducedMotion);
}

const ANIMATIONS: Record<string, (root: HTMLElement) => void> = { scan, plate };

async function article(post: Post) {
    const response = await fetch(`blogs/${post.file}`);
    if (!response.ok) throw new Error(`blogs/${post.file}: ${response.status}`);
    const markdown = await response.text();
    const { marked } = await import(MARKED);
    const body = h('div', { class: 'news-body' });
    body.innerHTML = marked.parse(markdown); // Posts are written by the site owner, so their HTML is trusted.
    body.querySelectorAll<HTMLElement>('[data-animation]').forEach((element) => ANIMATIONS[element.dataset.animation!]?.(element));
    const minutes = Math.max(1, Math.round(markdown.split(/\s+/).length / 220));
    document.title = `${post.title} | The AxiomTimes`;
    return [h('article', {},
        h('header', { class: 'mx-auto max-w-[44rem]' },
            kicker(post),
            h('h1', { class: 'mt-3 text-[clamp(2.4rem,5.5vw,4rem)] leading-[1.04] font-bold tracking-tight text-balance' }, post.title),
            h('p', { class: 'mt-5 text-xl leading-snug text-newsink/80' }, post.summary),
            dateline(post, ` · ${minutes} min read`)),
        ...(post.image ? [cover(post, 'mx-auto mt-10 max-w-[60rem]')] : []),
        h('div', { class: 'mx-auto max-w-[44rem]' }, body),
        h('p', { class: 'mx-auto mt-14 max-w-[44rem] border-t border-newsink pt-4 font-sans text-sm font-bold' },
            h('a', { href: 'blog.html', class: 'hover:underline' }, '← Back to the front page')))];
}

const paper = $('[data-paper]');
$('[data-today]').textContent = longDate(new Date().toISOString().slice(0, 10));
$('[data-footer]').textContent = `© ${new Date().getFullYear()} The AxiomTimes · Erik Serrano`;

try {
    const response = await fetch('blogs/posts.json');
    if (!response.ok) throw new Error(`blogs/posts.json: ${response.status}`);
    const posts = (await response.json() as Post[]).sort((a, b) => b.date.localeCompare(a.date));
    $('[data-edition]').textContent = `Vol. I · No. ${posts.length}`;
    const wanted = new URLSearchParams(location.search).get('post');
    const post = posts.find((p) => slug(p) === wanted);
    paper.replaceChildren(...(wanted === null ? frontPage(posts)
        : post ? await article(post)
        : [h('p', { class: 'py-20 text-center text-2xl italic' }, 'This story could not be found. ', h('a', { href: 'blog.html', class: 'underline' }, 'Back to the front page'), '.')]));
} catch (error) {
    console.error(error);
    paper.replaceChildren(h('p', { class: 'py-20 text-center text-xl italic' }, 'The presses jammed: this page could not load. Please reload.'));
}
