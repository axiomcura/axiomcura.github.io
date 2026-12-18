const ROWS = 16;
const COLUMNS = 24;
// Controls in the edge columns, as on a typical screening plate.
const DMSO_COLUMNS = [0, 1, 22, 23];
// DMSO first, then the perturbations. Positions are fractions of the canvas.
// The perturbation that lands closest to DMSO is highlighted as the candidate.
// cellX and cellY place a crop of a typical cell from that group beside its cluster.
const GROUPS = [
    { label: 'DMSO', color: '#f7f8f0', x: 0.5, y: 0.5, cellX: 0.34, cellY: 0.5 },
    { label: 'Pert 1', color: '#7aaace', x: 0.17, y: 0.24, cellX: 0.07, cellY: 0.42 },
    { label: 'Pert 2', color: '#8fd6b4', x: 0.47, y: 0.13, cellX: 0.32, cellY: 0.12 },
    { label: 'Pert 3', color: '#9cd5ff', x: 0.66, y: 0.36, cellX: 0.86, cellY: 0.3 },
    { label: 'Pert 4', color: '#f2c46d', x: 0.845, y: 0.69, cellX: 0.925, cellY: 0.88 },
    { label: 'Pert 5', color: '#f4a28c', x: 0.46, y: 0.85, cellX: 0.62, cellY: 0.88 },
    { label: 'Pert 6', color: '#c3a6f0', x: 0.21, y: 0.75, cellX: 0.075, cellY: 0.88 },
];
// Width of a cell crop, as a fraction of the canvas width.
const CROP = 0.13;
const SPREAD = 0.038;
const MOVE = 1500;
const STAGGER = 700;
const LINES = 900;
const HIGHLIGHT = 700;
const TOTAL = MOVE + STAGGER + LINES + HIGHLIGHT;
const HOLD = 3000;
const INK = '#1b3142';
const ACCENT = '#9cd5ff';
// The panel the plate sits on (deep in the site palette); crops are backed with it so lines do not show through dimmed ones.
const BACKGROUND = '#355872';

// Seeded, so every visit draws the same picture.
let seed = 384;
const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
};
const gaussian = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
// Keeps outliers from being cut off at the canvas edge.
const inside = (value: number) => Math.min(0.97, Math.max(0.03, value));
const progress = (value: number) => Math.min(1, Math.max(0, value));
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const wells = Array.from({ length: ROWS * COLUMNS }, (_, i) => {
    const column = i % COLUMNS;
    const group = GROUPS[DMSO_COLUMNS.includes(column) ? 0 : 1 + Math.floor(random() * (GROUPS.length - 1))]!;
    return {
        group,
        plateX: (column + 1) / (COLUMNS + 1),
        plateY: (Math.floor(i / COLUMNS) + 1) / (ROWS + 1),
        profileX: inside(group.x + gaussian() * SPREAD),
        profileY: inside(group.y + gaussian() * SPREAD * 1.5),
        delay: random() * STAGGER,
    };
});

export function setupPlate(canvas: HTMLCanvasElement, buttons: HTMLButtonElement[], pause: HTMLButtonElement, reducedMotion: boolean) {
    const context = canvas.getContext('2d')!;
    // 0 is the plate, TOTAL is the clusters with lines and the highlighted candidate.
    let clock = reducedMotion ? TOTAL : 0;
    let target = clock;
    let playing = !reducedMotion;
    let last = 0;
    let frame = 0;
    let timer = 0;
    // Pages using the plate sit at the site root, so this path works for all of them.
    const crops = GROUPS.map(({ label }) => Object.assign(new Image(), { src: `images/cell-crops/${label.replace(' ', '')}-cell.webp` }));

    const draw = () => {
        const { width, height } = canvas;
        const cell = width / (COLUMNS + 1);
        const [dmso, ...perts] = GROUPS;
        const distance = (group: typeof dmso) => Math.hypot((group!.x - dmso!.x) * width, (group!.y - dmso!.y) * height);
        const candidate = perts.reduce((best, group) => (distance(group) < distance(best) ? group : best));
        const lines = ease(progress((clock - MOVE - STAGGER) / LINES));
        const spot = ease(progress((clock - MOVE - STAGGER - LINES) / HIGHLIGHT));
        const ring = SPREAD * width * 2.6;
        context.clearRect(0, 0, width, height);

        context.globalAlpha = 0.45 * (1 - progress(clock / (MOVE + STAGGER)));
        context.strokeStyle = ACCENT;
        context.lineWidth = cell * 0.06;
        context.beginPath();
        context.roundRect(cell * 0.1, cell * 0.1, width - cell * 0.2, height - cell * 0.2, cell * 0.8);
        context.stroke();

        // Lines grow out from DMSO and sit under the wells.
        context.lineCap = 'round';
        const line = (group: typeof dmso, alpha: number, color: string, lineWidth: number) => {
            context.globalAlpha = alpha;
            context.strokeStyle = color;
            context.lineWidth = lineWidth;
            context.beginPath();
            context.moveTo(dmso!.x * width, dmso!.y * height);
            context.lineTo((dmso!.x + (group!.x - dmso!.x) * lines) * width, (dmso!.y + (group!.y - dmso!.y) * lines) * height);
            context.stroke();
        };
        perts.forEach((group) => line(group, 0.5 * lines * (group === candidate ? 1 : 1 - 0.5 * spot), dmso!.color, cell * 0.06));
        // A dimmer factor for the groups that are neither the reference nor the candidate.
        const dim = (group: typeof dmso) => (group === candidate || group === dmso ? 1 : 1 - 0.55 * spot);
        const crop = CROP * width;
        GROUPS.forEach((group) => {
            context.globalAlpha = 0.6 * lines * dim(group);
            context.strokeStyle = group.color;
            context.lineWidth = cell * 0.05;
            context.beginPath();
            context.moveTo(group.x * width, group.y * height);
            context.lineTo(group.cellX * width, group.cellY * height);
            context.stroke();
        });
        line(candidate, spot, ACCENT, cell * 0.12);

        for (const well of wells) {
            const t = ease(progress((clock - well.delay) / MOVE));
            context.globalAlpha = 0.92 * dim(well.group);
            context.fillStyle = well.group.color;
            context.beginPath();
            context.arc(
                (well.plateX + (well.profileX - well.plateX) * t) * width,
                (well.plateY + (well.profileY - well.plateY) * t) * height,
                cell * (0.34 - 0.12 * t),
                0,
                Math.PI * 2,
            );
            context.fill();
        }

        GROUPS.forEach((group, i) => {
            const image = crops[i]!;
            if (!image.naturalWidth) return;
            const left = group.cellX * width - crop / 2;
            const top = group.cellY * height - crop / 2;
            context.save();
            context.beginPath();
            context.roundRect(left, top, crop, crop, cell * 0.3);
            context.clip();
            context.globalAlpha = lines;
            context.fillStyle = BACKGROUND;
            context.fillRect(left, top, crop, crop);
            context.globalAlpha = lines * dim(group);
            context.drawImage(image, left, top, crop, crop);
            context.restore();
            context.globalAlpha = lines * dim(group);
            context.strokeStyle = group.color;
            context.lineWidth = cell * (group === candidate ? 0.1 + 0.08 * spot : 0.1);
            context.beginPath();
            context.roundRect(left, top, crop, crop, cell * 0.3);
            context.stroke();
        });

        context.globalAlpha = spot;
        context.strokeStyle = ACCENT;
        context.lineWidth = cell * 0.09;
        context.beginPath();
        context.arc(candidate.x * width, candidate.y * height, ring * (1.25 - 0.25 * spot), 0, Math.PI * 2);
        context.stroke();

        context.font = `600 ${cell * 0.55}px "Schibsted Grotesk", sans-serif`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        const pill = (text: string, x: number, y: number, alpha: number, fill: string, color: string) => {
            const pillWidth = context.measureText(text).width + cell * 0.8;
            const pillHeight = cell * 0.95;
            context.globalAlpha = alpha;
            context.fillStyle = fill;
            context.beginPath();
            context.roundRect(x - pillWidth / 2, y - pillHeight / 2, pillWidth, pillHeight, pillHeight / 2);
            context.fill();
            context.fillStyle = color;
            context.fillText(text, x, y + cell * 0.03);
        };
        GROUPS.forEach((group) => pill(group.label, group.x * width, group.y * height, lines * 0.9, INK, dmso!.color));
        pill(candidate.label, candidate.x * width, candidate.y * height, lines * spot, ACCENT, INK);
        pill('Top candidate', candidate.x * width, candidate.y * height - ring - cell * 0.9, spot, ACCENT, INK);
    };

    const showPressed = () => buttons.forEach((button) =>
        button.setAttribute('aria-pressed', String((button.dataset.view === 'profiles') === (target === TOTAL))));

    const schedule = () => {
        clearTimeout(timer);
        if (playing) timer = setTimeout(() => go(target ? 0 : TOTAL), HOLD);
    };

    const tick = (now: number) => {
        // Back to the plate at double speed, so the loop spends its time on the result.
        const step = (now - last) * (target < clock ? 2 : 1);
        last = now;
        clock = target > clock ? Math.min(target, clock + step) : Math.max(target, clock - step);
        draw();
        if (clock === target) {
            frame = 0;
            schedule();
        } else {
            frame = requestAnimationFrame(tick);
        }
    };

    const go = (to: number) => {
        target = to;
        showPressed();
        if (reducedMotion) {
            clock = target;
            draw();
        } else if (!frame) {
            last = performance.now();
            frame = requestAnimationFrame(tick);
        }
    };

    const setPlaying = (value: boolean) => {
        playing = value;
        pause.textContent = value ? 'Pause' : 'Play';
        clearTimeout(timer);
        cancelAnimationFrame(frame);
        frame = 0;
        // Resume a paused move, or wait at the current view before the next one.
        if (value && clock !== target) go(target);
        else if (value) schedule();
    };

    crops.forEach((image) => image.addEventListener('load', draw));
    new ResizeObserver(() => {
        canvas.width = canvas.clientWidth * devicePixelRatio;
        canvas.height = canvas.clientHeight * devicePixelRatio;
        draw();
    }).observe(canvas);
    // The labels need the web font, which may arrive after the first draw.
    document.fonts.ready.then(draw);

    showPressed();
    pause.hidden = reducedMotion;
    pause.addEventListener('click', () => setPlaying(!playing));
    buttons.forEach((button) => button.addEventListener('click', () => {
        setPlaying(false);
        go(button.dataset.view === 'profiles' ? TOTAL : 0);
    }));
    if (playing) timer = setTimeout(() => go(TOTAL), 1200);
}
