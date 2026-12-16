import { setupPlate } from './plate.js';

interface Link { label: string; url: string }
interface Work {
    id: string; name: string; type: string; layout: 'wide' | 'tall'; tone: 'sky' | 'steel' | 'deep' | 'ink' | 'photo'; image: string;
    title: string; authors: string[]; journal: string; year: number; volume?: string; number?: string; pages?: string; doi: string; preprint?: boolean;
    summary: string; description: string; points: string[]; install?: string; github?: string; docs?: string;
}
interface Picture { src: string; title: string; caption: string; alt: string }
interface Site {
    navigation: Link[];
    profile: { name: string; headline: string; summary: string; image: { src: string; alt: string }; cv: string };
    works: Work[];
    toolkit: { work: string; logo: string; have: string; input: string; output: string }[];
    gallery: Picture[];
    about: string[];
    focusAreas: { title: string; description: string }[];
    skills: { title: string; items?: string[]; description?: string }[];
    education: { institution: string; degree: string; location: string; dates: string }[];
    contact: { copy: string; include: string[]; links: Link[] };
}

const OWNER = 'Serrano, Erik';
const TONES = { sky: 'bg-sky wells', steel: 'bg-steel wells', deep: 'bg-deep wells', ink: 'bg-ink wells', photo: 'bg-white' };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...children: (Node | string)[]) {
    const element = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, value));
    element.append(...children);
    return element;
}

const external = ({ label, url }: Link, className: string) =>
    h('a', { href: url, class: className, target: '_blank', rel: 'noopener' }, label);

function copyButton(label: string, text: string, className: string) {
    const button = h('button', { type: 'button', class: className, 'aria-live': 'polite' }, label);
    button.addEventListener('click', async () => {
        button.textContent = await navigator.clipboard.writeText(text).then(() => 'Copied', () => 'Copy failed');
        setTimeout(() => (button.textContent = label), 1800);
    });
    return button;
}

function installCommand(command: string) {
    return h('div', { class: 'flex items-center justify-between gap-4 rounded-xl bg-ink py-2 pr-2 pl-4 text-paper' },
        h('code', { class: 'overflow-x-auto font-mono text-sm whitespace-nowrap' }, command),
        copyButton('Copy', command, 'button shrink-0 bg-paper/15 px-4 py-2 text-sm hover:bg-paper/25'));
}

function bibtex(work: Work) {
    const fields = {
        title: `{${work.title}}`, author: work.authors.join(' and '), journal: work.journal, year: String(work.year),
        volume: work.volume, number: work.number, pages: work.pages?.replace('-', '--'), doi: work.doi,
    };
    const lines = Object.entries(fields).filter(([, value]) => value).map(([key, value]) => `  ${key} = {${value}}`);
    return `@article{${work.id}${work.year},\n${lines.join(',\n')}\n}`;
}

const role = (work: Work) => (work.authors[0] === OWNER ? 'First author' : 'Co-author');
const venue = (work: Work) => `${work.journal}${work.preprint ? ' preprint' : ''}, ${work.year}`;

const pointList = (work: Work) =>
    h('ul', { class: 'mt-5 list-disc space-y-2 pl-5 leading-relaxed marker:text-steel' }, ...work.points.map((point) => h('li', {}, point)));

function workMedia(work: Work, className: string) {
    const image = work.tone === 'photo'
        ? h('img', { src: work.image, alt: '', loading: 'lazy', class: 'absolute inset-0 size-full object-cover' })
        : h('img', { src: work.image, alt: '', loading: 'lazy', class: 'absolute inset-0 m-auto h-3/5 max-h-56 w-3/5 object-contain' });
    return h('div', { class: `relative overflow-hidden ${TONES[work.tone]} ${className}` }, image);
}

/* Dialog: the clicked picture morphs into the open one where view transitions are supported. */
const dialog = $<HTMLDialogElement>('[data-dialog]');
let closeDialog = () => dialog.close();

function morph(from: HTMLElement, to: HTMLElement, update: () => void) {
    if (reducedMotion || !document.startViewTransition) return update();
    from.style.viewTransitionName = 'picture';
    const transition = document.startViewTransition(() => {
        from.style.viewTransitionName = '';
        update();
        to.style.viewTransitionName = 'picture';
    });
    transition.finished.finally(() => (to.style.viewTransitionName = ''));
}

function openDialog(source: HTMLElement, picture: HTMLElement, width: string, ...content: Node[]) {
    const close = h('button', { type: 'button', class: 'round-button sticky top-3 z-10 float-right mt-3 mr-3 -mb-15 bg-white text-ink', 'aria-label': 'Close' }, '×');
    close.addEventListener('click', () => closeDialog());
    dialog.style.maxWidth = width;
    dialog.replaceChildren(close, picture, ...content);
    closeDialog = () => morph(picture, source, () => dialog.close());
    morph(source, picture, () => {
        dialog.showModal();
        dialog.scrollTop = 0;
    });
}

function openWork(work: Work, source: HTMLElement) {
    const authors = work.authors.flatMap((author, index) => {
        const name = author.split(', ').reverse().join(' ');
        return [index ? ', ' : '', author === OWNER ? h('strong', { class: 'text-ink' }, name) : name];
    });
    const secondary = 'button border border-deep/30 hover:border-deep hover:bg-sky/30';

    openDialog(source, workMedia(work, work.tone === 'photo' ? 'aspect-[16/9]' : 'h-52 sm:h-64'), '52rem',
        h('div', { class: 'p-6 sm:p-10' },
            h('p', { class: 'font-semibold text-deep' }, `${venue(work)}. ${role(work)}.`),
            h('h2', { id: 'sheet-title', class: 'mt-2 text-2xl leading-tight font-bold tracking-tight text-balance sm:text-3xl' }, work.title),
            h('p', { class: 'mt-5 text-lg leading-relaxed' }, work.description),
            pointList(work),
            h('div', { class: 'mt-8 flex flex-wrap gap-3' },
                external({ label: work.preprint ? 'Read the preprint' : 'Read the paper', url: `https://doi.org/${work.doi}` }, 'button bg-deep text-paper hover:bg-ink'),
                ...(work.github ? [external({ label: 'GitHub', url: work.github }, secondary)] : []),
                ...(work.docs ? [external({ label: 'Documentation', url: work.docs }, secondary)] : []),
                copyButton('Copy BibTeX', bibtex(work), secondary)),
            ...(work.install ? [h('div', { class: 'mt-6' }, installCommand(work.install))] : []),
            h('p', { class: 'mt-8 border-t border-deep/15 pt-5 text-sm leading-relaxed text-ink/75' }, ...authors)));
}

function workTile(work: Work) {
    const wide = work.layout === 'wide';
    const photo = work.tone === 'photo';
    const span = photo ? 'lg:col-span-6' : wide ? 'lg:col-span-4' : 'lg:col-span-2';
    const media = workMedia(work, photo ? 'aspect-video self-center lg:ml-5 lg:rounded-xl' : 'min-h-60');
    const open = h('button', { type: 'button', class: 'text-left text-balance after:absolute after:inset-0' }, work.title);
    open.addEventListener('click', () => openWork(work, media));

    return h('article', { id: work.id, class: `reveal scroll-mt-12 ${span}` },
        h('div', { class: `tile h-full ${photo ? 'lg:grid-cols-[1.7fr_1fr]' : wide ? 'md:grid-cols-2' : 'md:max-lg:grid-cols-2 lg:grid-rows-[auto_1fr]'}` },
            media,
            h('div', { class: 'flex flex-col p-6 sm:p-7' },
                h('p', { class: 'text-sm font-semibold text-deep' }, `${work.type}, ${venue(work)}`),
                h('h3', { class: 'mt-3 text-xl leading-snug font-bold tracking-tight' }, open),
                h('p', { class: 'mt-3 leading-relaxed text-ink/80' }, work.summary),
                ...(wide ? [pointList(work)] : []),
                h('p', { class: 'mt-auto pt-6 text-sm font-semibold' }, role(work)))));
}

function toolRow(site: Site, entry: Site['toolkit'][number], index: number) {
    const work = site.works.find(({ id }) => id === entry.work)!;
    const term = (label: string, text: string) => h('div', {},
        h('dt', { class: 'font-semibold' }, label), h('dd', { class: 'mt-1 leading-relaxed text-ink/80' }, text));
    const link = 'font-semibold underline decoration-steel decoration-2 underline-offset-4 hover:decoration-deep';

    return h('details', { class: 'tool border-b border-deep/25', name: 'toolkit', ...(index ? {} : { open: '' }) },
        h('summary', { class: 'flex list-none items-center gap-5 py-6' },
            h('img', { src: entry.logo, alt: '', class: 'size-12 shrink-0 object-contain' }),
            h('span', { class: 'grow text-lg leading-snug font-semibold sm:text-xl' }, entry.have),
            h('span', { class: 'plus text-3xl font-light', 'aria-hidden': 'true' }, '+')),
        h('div', { class: 'pb-8 sm:pl-17' },
            h('p', { class: 'text-2xl font-bold tracking-tight' }, `Use ${work.name}`),
            h('dl', { class: 'mt-4 grid gap-5 sm:grid-cols-2' }, term('Goes in', entry.input), term('Comes out', entry.output)),
            h('div', { class: 'mt-6' }, installCommand(work.install!)),
            h('p', { class: 'mt-5 flex flex-wrap gap-6' },
                external({ label: 'Source code', url: work.github! }, link),
                ...(work.docs ? [external({ label: 'Documentation', url: work.docs }, link)] : []),
                external({ label: 'Ask a question', url: `${work.github}/issues` }, link))));
}

function pictureCard(picture: Picture) {
    const image = h('img', { src: picture.src, alt: picture.alt, width: '1344', height: '756', loading: 'lazy', class: 'w-full rounded-2xl transition duration-500 ease-out group-hover:brightness-95' });
    const button = h('button', { type: 'button', class: 'group block w-full rounded-2xl', 'aria-label': `Enlarge: ${picture.title}` }, image);
    button.addEventListener('click', () => {
        const large = h('img', { src: picture.src, alt: picture.alt, width: '1344', height: '756', class: 'w-full' });
        openDialog(image, large, 'min(84rem, 145dvh)',
            h('div', { class: 'p-5 sm:px-8' },
                h('h2', { id: 'sheet-title', class: 'subheading' }, picture.title),
                h('p', { class: 'mt-1 text-ink/80' }, picture.caption)));
    });
    return h('figure', { class: 'w-[min(86vw,54rem)] shrink-0 snap-start' }, button,
        h('figcaption', { class: 'mt-5 max-w-[36rem]' },
            h('h3', { class: 'subheading' }, picture.title),
            h('p', { class: 'mt-1 leading-relaxed text-ink/80' }, picture.caption)));
}

function render(site: Site) {
    const { profile, contact } = site;
    $('[data-nav]').append(...site.navigation.map(({ label, url }) => h('li', {}, h('a', { href: url }, label))));
    $('[data-headline]').textContent = profile.headline;
    $('[data-summary]').textContent = profile.summary;
    $('[data-works]').append(...site.works.map(workTile));
    $('[data-toolkit]').append(...site.toolkit.map((entry, index) => toolRow(site, entry, index)));
    $('[data-gallery]').append(...site.gallery.map(pictureCard));
    $('[data-portrait]').setAttribute('alt', profile.image.alt);
    $('[data-portrait]').setAttribute('src', profile.image.src);
    $('[data-about]').append(...site.about.map((text) => h('p', {}, text)));
    $('[data-cv]').setAttribute('href', profile.cv);
    $('[data-focus]').append(...site.focusAreas.map((area) => h('div', { class: 'reveal border-t-4 border-sky pt-5' },
        h('h3', { class: 'subheading' }, area.title),
        h('p', { class: 'mt-2 leading-relaxed text-ink/80' }, area.description))));
    $('[data-education]').append(...site.education.map((item) => h('li', { class: 'py-4' },
        h('p', { class: 'font-semibold' }, item.degree),
        h('p', { class: 'text-ink/80' }, `${item.institution}, ${item.dates.replace('-', '–')}`))));
    $('[data-skills]').append(...site.skills.map((skill) => h('div', { class: 'grid gap-1 py-4 sm:grid-cols-[10rem_1fr]' },
        h('dt', { class: 'font-semibold' }, skill.title),
        h('dd', { class: 'text-ink/80' }, skill.items?.join(', ') ?? skill.description ?? ''))));
    $('[data-contact-copy]').textContent = contact.copy;
    $('[data-contact-links]').append(...contact.links.map((link) => external(link, 'button border border-paper/40 hover:border-sky hover:bg-sky hover:text-ink')));
    $('[data-contact-include]').append(...contact.include.map((text) => h('li', { class: 'py-3.5' }, text)));
    $('[data-footer]').textContent = `© ${new Date().getFullYear()} ${profile.name}`;
}

function setupInteractions() {
    setupPlate($<HTMLCanvasElement>('[data-plate]'), [...document.querySelectorAll<HTMLButtonElement>('[data-view]')], $<HTMLButtonElement>('[data-pause]'), reducedMotion);

    const menu = $('[data-nav]');
    menu.addEventListener('click', () => menu.matches(':popover-open') && menu.hidePopover());

    const strip = $('[data-gallery]');
    document.querySelectorAll<HTMLElement>('[data-scroll]').forEach((button) => button.addEventListener('click', () =>
        strip.scrollBy({ left: Number(button.dataset.scroll) * strip.firstElementChild!.clientWidth, behavior: reducedMotion ? 'auto' : 'smooth' })));

    dialog.addEventListener('click', (event) => event.target === dialog && closeDialog());
    dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        closeDialog();
    });

    const observer = new IntersectionObserver((entries) => entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
        target.classList.add('shown');
        observer.unobserve(target);
    }), { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));

    // The sections were empty when the browser first looked for the linked one.
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

try {
    const response = await fetch('data/site.json');
    if (!response.ok) throw new Error(`data/site.json: ${response.status}`);
    render(await response.json());
    setupInteractions();
} catch (error) {
    console.error(error);
    $('#main').replaceChildren(h('p', { class: 'wrap section text-lg' },
        'This page could not load its content. Please reload, or find Erik on ',
        external({ label: 'GitHub', url: 'https://github.com/axiomcura' }, 'underline'), '.'));
}
