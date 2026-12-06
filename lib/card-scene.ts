import type { CardContent } from "./card-content";

/**
 * Share-card layout as DATA. `buildCardScene` turns content into a flat list of drawing ops, and a
 * thin painter (HighlightCard.tsx) replays them on a canvas. Keeping layout pure makes it testable
 * and lets us render the very same scene anywhere (the tests render PNG previews).
 */

export type CardFormat = "landscape" | "portrait";
export const CARD_SIZES: Record<CardFormat, { w: number; h: number; label: string; hint: string }> =
    {
        landscape: {
            w: 1200,
            h: 630,
            label: "Link preview",
            hint: "1200×630, for links on X, LinkedIn and Facebook",
        },
        portrait: {
            w: 1080,
            h: 1350,
            label: "Feed post",
            hint: "1080×1350, for Instagram and LinkedIn feed posts",
        },
    };

export type FontSpec = { size: number; weight: number; mono?: boolean; ls?: number };
export type Measure = (text: string, font: FontSpec) => number;

export type Op =
    | {
          t: "rect";
          x: number;
          y: number;
          w: number;
          h: number;
          r?: number;
          fill?: string;
          stroke?: string;
          lw?: number;
          alpha?: number;
      }
    | {
          t: "text";
          x: number;
          y: number;
          s: string;
          size: number;
          weight: number;
          mono?: boolean;
          fill: string;
          align?: "left" | "center" | "right";
          alpha?: number;
          ls?: number;
          maxW?: number;
      }
    | {
          t: "poly";
          pts: [number, number][];
          fill?: string;
          stroke?: string;
          lw?: number;
          alpha?: number;
      }
    | {
          t: "line";
          x1: number;
          y1: number;
          x2: number;
          y2: number;
          stroke: string;
          lw: number;
          alpha?: number;
      }
    | {
          t: "circle";
          x: number;
          y: number;
          r: number;
          fill?: string;
          stroke?: string;
          lw?: number;
          alpha?: number;
      }
    | { t: "avatar"; x: number; y: number; size: number; initial: string };

export type Scene = { width: number; height: number; ops: Op[] };

export const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
export const fontString = (f: FontSpec) => `${f.weight} ${f.size}px ${f.mono ? MONO : SANS}`;

const C = {
    bg: "#131314",
    panel: "#1e1f20",
    border: "#2e3033",
    text: "#e3e3e3",
    soft: "#c4c7c5",
    muted: "#9aa0a6",
    green: "#81c995",
    primary: "#8ab4f8",
    amber: "#fdd663",
    purple: "#c58af9",
};

// Text helpers
const widthOf = (m: Measure, s: string, f: FontSpec) => m(s, f);

/** Greedy word wrap; the last line gets an ellipsis if the text had to be cut. */
export function wrapLines(
    m: Measure,
    text: string,
    f: FontSpec,
    maxW: number,
    maxLines: number,
): string[] {
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let line = "";
    let i = 0;
    for (; i < words.length; i++) {
        const next = line ? `${line} ${words[i]}` : words[i]!;
        if (widthOf(m, next, f) <= maxW || !line) line = next;
        else {
            lines.push(line);
            line = words[i]!;
            if (lines.length === maxLines) break;
        }
    }
    const cut = lines.length === maxLines;
    if (!cut && line) lines.push(line);
    if (cut || i < words.length) {
        let last = lines[maxLines - 1] ?? line;
        while (last.length > 1 && widthOf(m, `${last}…`, f) > maxW)
            last = last.slice(0, -1).trimEnd();
        lines[maxLines - 1] = `${last}…`;
    }
    return lines.slice(0, maxLines);
}

/** Largest size in [min, max] whose wrapped text fits in `maxLines` lines without being cut. */
export function fitLines(
    m: Measure,
    text: string,
    base: Omit<FontSpec, "size">,
    maxW: number,
    maxLines: number,
    max: number,
    min: number,
) {
    for (let size = max; size >= min; size -= 2) {
        const font = { ...base, size };
        const lines = wrapLines(m, text, font, maxW, maxLines);
        if (!lines.some((l) => l.endsWith("…")) || size - 2 < min) return { size, lines };
    }
    return { size: min, lines: wrapLines(m, text, { ...base, size: min }, maxW, maxLines) };
}

const fitSingle = (
    m: Measure,
    text: string,
    base: Omit<FontSpec, "size">,
    maxW: number,
    max: number,
    min: number,
) => {
    let size = max;
    while (size > min && m(text, { ...base, size }) > maxW) size -= 1;
    return size;
};

// Building blocks
type Ctx = { m: Measure; ops: Op[]; W: number; H: number };

function background({ ops, W, H }: Ctx) {
    ops.push({ t: "rect", x: 0, y: 0, w: W, h: H, fill: C.bg });
    ops.push({ t: "rect", x: 20, y: 20, w: W - 40, h: H - 40, r: 8, stroke: C.border, lw: 2 });
}

function header(ctx: Ctx, c: CardContent, x: number, y: number, right: number, scale = 1) {
    const { ops, m } = ctx;
    const size = 56 * scale;
    ops.push({ t: "avatar", x, y, size, initial: (c.name[0] ?? "?").toUpperCase() });
    const tx = x + size + 18 * scale;
    const pillFont: FontSpec = { size: 17 * scale, weight: 600 };
    const pillText = `${c.year} Rewind`;
    const pillW = m(pillText, pillFont) + 36 * scale;
    const maxName = right - pillW - tx - 24;
    const nameSize = fitSingle(m, c.name, { weight: 700 }, maxName, 26 * scale, 16);
    ops.push({
        t: "text",
        x: tx,
        y: y + 25 * scale,
        s: c.name,
        size: nameSize,
        weight: 700,
        fill: C.text,
        maxW: maxName,
    });
    ops.push({
        t: "text",
        x: tx,
        y: y + 50 * scale,
        s: `@${c.login}`,
        size: 16 * scale,
        weight: 400,
        mono: true,
        fill: C.muted,
        maxW: maxName,
    });
    const ph = 38 * scale;
    ops.push({
        t: "rect",
        x: right - pillW,
        y: y + (size - ph) / 2,
        w: pillW,
        h: ph,
        r: 6,
        stroke: C.border,
        lw: 1.5,
    });
    ops.push({
        t: "text",
        x: right - pillW / 2,
        y: y + size / 2 + 5.5 * scale,
        s: pillText,
        size: pillFont.size,
        weight: pillFont.weight,
        fill: C.soft,
        align: "center",
    });
    return y + size;
}

function eyebrow(ctx: Ctx, c: CardContent, x: number, y: number, scale = 1) {
    ctx.ops.push({
        t: "text",
        x,
        y,
        s: c.eyebrow,
        size: 18 * scale,
        weight: 500,
        fill: C.muted,
    });
}

function statsRow(
    ctx: Ctx,
    c: CardContent,
    x: number,
    y: number,
    w: number,
    h: number,
    gap: number,
    scale = 1,
) {
    const { ops, m } = ctx;
    const tileW = (w - gap * (c.stats.length - 1)) / c.stats.length;
    c.stats.forEach((s, i) => {
        const tx = x + i * (tileW + gap);
        ops.push({
            t: "rect",
            x: tx,
            y,
            w: tileW,
            h,
            r: 8,
            fill: C.panel,
            stroke: C.border,
            lw: 1.5,
        });
        const maxW = tileW - 40 * scale;
        const vs = fitSingle(m, s.value, { weight: 800, mono: true }, maxW, 50 * scale, 22);
        ops.push({
            t: "text",
            x: tx + 22 * scale,
            y: y + h * 0.5,
            s: s.value,
            size: vs,
            weight: 800,
            mono: true,
            fill: C.text,
            maxW,
        });
        const ls = fitSingle(m, s.label, { weight: 500 }, maxW, 17 * scale, 11);
        ops.push({
            t: "text",
            x: tx + 22 * scale,
            y: y + h * 0.5 + 26 * scale,
            s: s.label,
            size: ls,
            weight: 500,
            fill: C.muted,
            maxW,
        });
    });
}

function radar(ctx: Ctx, c: CardContent, cx: number, cy: number, r: number, scale = 1) {
    const { ops } = ctx;
    const axes = c.axes!;
    const n = axes.length;
    const at = (i: number, rad: number): [number, number] => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad];
    };
    for (const f of [0.25, 0.5, 0.75, 1])
        ops.push({ t: "poly", pts: axes.map((_, i) => at(i, r * f)), stroke: C.border, lw: 1.5 });
    axes.forEach((_, i) => {
        const [x, y] = at(i, r);
        ops.push({ t: "line", x1: cx, y1: cy, x2: x, y2: y, stroke: C.border, lw: 1.5 });
    });
    const pts = axes.map((a, i) => at(i, (r * Math.max(a.value, 4)) / 100));
    ops.push({ t: "poly", pts, fill: C.primary, alpha: 0.3 });
    ops.push({ t: "poly", pts, stroke: "#58a6ff", lw: 3 * scale });
    pts.forEach(([x, y]) => ops.push({ t: "circle", x, y, r: 5 * scale, fill: "#79b8ff" }));
    axes.forEach((a, i) => {
        const [x, y] = at(i, r + 20 * scale);
        const align = Math.abs(x - cx) < 6 ? "center" : x < cx ? "right" : "left";
        const top = y < cy - r * 0.9;
        const vy = top ? y - 20 * scale : y - 2 * scale;
        ops.push({
            t: "text",
            x,
            y: vy,
            s: `${a.value}%`,
            size: 20 * scale,
            weight: 800,
            mono: true,
            fill: C.text,
            align,
        });
        ops.push({
            t: "text",
            x,
            y: vy + 19 * scale,
            s: a.label,
            size: 14 * scale,
            weight: 500,
            fill: C.muted,
            align,
        });
    });
}

function languageRows(ctx: Ctx, c: CardContent, x: number, y: number, w: number, scale = 1) {
    const { ops } = ctx;
    ops.push({
        t: "text",
        x,
        y,
        s: c.languagesHeading,
        size: 17 * scale,
        weight: 600,
        fill: C.muted,
    });
    const rows = c.languages.slice(0, 5);
    const max = Math.max(1, ...rows.map((l) => l.percent));
    rows.forEach((l, i) => {
        const ry = y + 34 * scale + i * 46 * scale;
        ops.push({
            t: "text",
            x,
            y: ry,
            s: l.name,
            size: 18 * scale,
            weight: 600,
            fill: C.soft,
            maxW: w * 0.6,
        });
        ops.push({
            t: "text",
            x: x + w,
            y: ry,
            s: `${Math.round(l.percent)}%`,
            size: 18 * scale,
            weight: 700,
            mono: true,
            fill: C.text,
            align: "right",
        });
        ops.push({ t: "rect", x, y: ry + 10 * scale, w, h: 8 * scale, r: 4, fill: C.panel });
        ops.push({
            t: "rect",
            x,
            y: ry + 10 * scale,
            w: Math.max(8 * scale, (l.percent / max) * w),
            h: 8 * scale,
            r: 4,
            fill: C.green,
        });
    });
}

function languageBar(ctx: Ctx, c: CardContent, x: number, y: number, w: number, scale = 1) {
    const { ops, m } = ctx;
    const langs = c.languages.slice(0, 5);
    if (!langs.length) return;
    ops.push({
        t: "text",
        x,
        y,
        s: c.languagesHeading,
        size: 16 * scale,
        weight: 600,
        fill: C.muted,
    });
    const total = langs.reduce((a, l) => a + l.percent, 0) || 1;
    let cur = x;
    langs.forEach((l, i) => {
        const lw = (l.percent / total) * w;
        ops.push({
            t: "rect",
            x: cur,
            y: y + 14 * scale,
            w: Math.max(lw - 3, 2),
            h: 12 * scale,
            r: 6,
            fill: [C.green, C.amber, C.purple, C.primary, "#db6d28"][i]!,
        });
        cur += lw;
    });
    let lx = x;
    langs.forEach((l, i) => {
        const label = `${l.name} ${Math.round(l.percent)}%`;
        const f: FontSpec = { size: 16 * scale, weight: 500 };
        const lwid = m(label, f) + 40 * scale;
        if (lx + lwid > x + w + 20) return;
        ops.push({
            t: "circle",
            x: lx + 5,
            y: y + 50 * scale,
            r: 5,
            fill: [C.green, C.amber, C.purple, C.primary, "#db6d28"][i]!,
        });
        ops.push({
            t: "text",
            x: lx + 18,
            y: y + 56 * scale,
            s: label,
            size: f.size,
            weight: 500,
            fill: C.muted,
        });
        lx += lwid;
    });
}

/** One bar per week, so the shape of the year is visibly this person's. */
function skyline(ctx: Ctx, c: CardContent, x: number, y: number, w: number, h: number, scale = 1) {
    const { ops, m } = ctx;
    const weeks = c.weeks!;
    const n = weeks.length;
    const gap = 3 * scale;
    const bw = (w - gap * (n - 1)) / n;
    const max = Math.max(1, ...weeks.map((k) => k.total));
    const nonZero = weeks
        .map((k) => k.total)
        .filter((v) => v > 0)
        .sort((a, b) => a - b);
    const q = (p: number) =>
        nonZero[Math.min(nonZero.length - 1, Math.floor(nonZero.length * p))] ?? 0;
    const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
    const alphaFor = (v: number) => (v <= q1 ? 0.4 : v <= q2 ? 0.6 : v <= q3 ? 0.8 : 1);
    const top = y; // top of the bar area; baseline at y + h
    weeks.forEach((k, i) => {
        const isPeak = c.peak?.index === i;
        const bh = k.total === 0 ? 3 * scale : Math.max(5 * scale, Math.sqrt(k.total / max) * h);
        ops.push({
            t: "rect",
            x: x + i * (bw + gap),
            y: top + h - bh,
            w: bw,
            h: bh,
            r: Math.min(3, bw / 2),
            fill: isPeak ? C.green : k.total === 0 ? C.border : C.primary,
            alpha: isPeak || k.total === 0 ? 1 : alphaFor(k.total),
        });
    });
    if (c.peak) {
        const px = x + c.peak.index * (bw + gap) + bw / 2;
        const f: FontSpec = { size: 14 * scale, weight: 600 };
        const tw = m(c.peak.label, f);
        const ax = Math.min(Math.max(px, x + tw / 2), x + w - tw / 2);
        ops.push({
            t: "text",
            x: ax,
            y: top - 12 * scale,
            s: c.peak.label,
            size: f.size,
            weight: 600,
            fill: "#79b8ff",
            align: "center",
        });
    }
    ops.push({
        t: "line",
        x1: x,
        y1: top + h + 8 * scale,
        x2: x + w,
        y2: top + h + 8 * scale,
        stroke: C.border,
        lw: 1.5,
    });
    ops.push({
        t: "text",
        x,
        y: top + h + 30 * scale,
        s: "Jan",
        size: 14 * scale,
        weight: 500,
        fill: C.muted,
    });
    ops.push({
        t: "text",
        x: x + w,
        y: top + h + 30 * scale,
        s: c.weeks!.length >= 50 ? "Dec" : "Today",
        size: 14 * scale,
        weight: 500,
        fill: C.muted,
        align: "right",
    });
    ops.push({
        t: "text",
        x: x + w / 2,
        y: top + h + 30 * scale,
        s: c.weeklyChartHint,
        size: 14 * scale,
        weight: 500,
        fill: C.muted,
        align: "center",
    });
}

function footer(
    ctx: Ctx,
    c: CardContent,
    x: number,
    right: number,
    y: number,
    host: string,
    scale = 1,
) {
    const { ops } = ctx;
    ops.push({
        t: "text",
        x,
        y,
        s: "GitHub Rewind",
        size: 17 * scale,
        weight: 700,
        fill: C.text,
    });
    ops.push({
        t: "text",
        x: right,
        y,
        s: `${c.footerCtaPrefix} ${host}`,
        size: 16 * scale,
        weight: 600,
        fill: "#79b8ff",
        align: "right",
        maxW: (right - x) * 0.7,
    });
}

// Layouts
/** Persona gets the largest size that still leaves room for the hook, never cut with an ellipsis if avoidable. */
function fitPersona(
    m: Measure,
    text: string,
    colW: number,
    maxLines: number,
    max: number,
    min: number,
    room: (personaHeight: number) => boolean,
) {
    for (let size = max; size >= min; size -= 2) {
        const lines = wrapLines(m, text, { size, weight: 800 }, colW, maxLines);
        const cut = lines.some((l) => l.endsWith("…"));
        if (!cut && room(lines.length * size * 1.08)) return { size, lines };
    }
    return { size: min, lines: wrapLines(m, text, { size: min, weight: 800 }, colW, maxLines) };
}

function landscape(ctx: Ctx, c: CardContent, host: string) {
    const { W, H, m, ops } = ctx;
    const pad = 64;
    const colW = 620;
    background(ctx);
    header(ctx, c, pad, 46, W - pad);

    eyebrow(ctx, c, pad, 152);
    const top = 168;
    const statsTop = 358;
    const avail = statsTop - 18 - top;

    const hookSize = 24;
    const hookLines = wrapLines(m, c.line, { size: hookSize, weight: 500 }, colW, 2);
    const hookH = hookLines.length * hookSize * 1.28;
    const persona = fitPersona(m, c.persona, colW, 2, 72, 40, (ph) => ph + 12 + hookH <= avail);
    const lh = persona.size * 1.08;
    persona.lines.forEach((line, i) =>
        ops.push({
            t: "text",
            x: pad,
            y: top + persona.size * 0.86 + i * lh,
            s: line,
            size: persona.size,
            weight: 800,
            fill: C.text,
            maxW: colW,
        }),
    );
    const hookTop = top + persona.lines.length * lh + 12;
    hookLines.forEach((line, i) =>
        ops.push({
            t: "text",
            x: pad,
            y: hookTop + hookSize * 0.9 + i * hookSize * 1.28,
            s: line,
            size: hookSize,
            weight: 500,
            fill: C.soft,
            maxW: colW,
        }),
    );

    statsRow(ctx, c, pad, statsTop, colW, 102, 16);

    const rx = 720;
    const rw = W - pad - rx;
    if (c.axes) {
        ops.push({
            t: "text",
            x: rx + rw / 2,
            y: 124,
            s: c.fingerprintHeading,
            size: 16,
            weight: 600,
            fill: C.muted,
            align: "center",
        });
        radar(ctx, c, rx + rw / 2, 294, 100);
    } else {
        languageRows(ctx, c, rx, 150, rw);
    }

    if (c.weeks) skyline(ctx, c, pad, 498, W - pad * 2, 40);
    else if (c.axes) languageBar(ctx, c, pad, 500, W - pad * 2);
    footer(ctx, c, pad, W - pad, H - 36, host);
}

function portrait(ctx: Ctx, c: CardContent, host: string) {
    const { W, H, m, ops } = ctx;
    const pad = 72;
    const colW = W - pad * 2;
    background(ctx);
    header(ctx, c, pad, 64, W - pad, 1.1);

    eyebrow(ctx, c, pad, 196, 1.15);
    const top = 214;
    const statsTop = 944;
    const bandBottom = statsTop - 24;

    const hookSize = 30;
    const hookLines = wrapLines(m, c.line, { size: hookSize, weight: 500 }, colW, 2);
    const hookH = hookLines.length * hookSize * 1.3;
    // Leave at least 380px for the radar band; fall back to language rows when there is no radar.
    const minBand = c.axes ? 440 : 0;
    const persona = fitPersona(
        m,
        c.persona,
        colW,
        3,
        104,
        56,
        (ph) => bandBottom - (top + ph + 16 + hookH + 16) >= minBand,
    );
    const lh = persona.size * 1.06;
    persona.lines.forEach((line, i) =>
        ops.push({
            t: "text",
            x: pad,
            y: top + persona.size * 0.86 + i * lh,
            s: line,
            size: persona.size,
            weight: 800,
            fill: C.text,
            maxW: colW,
        }),
    );
    const hookTop = top + persona.lines.length * lh + 16;
    hookLines.forEach((line, i) =>
        ops.push({
            t: "text",
            x: pad,
            y: hookTop + hookSize * 0.9 + i * hookSize * 1.3,
            s: line,
            size: hookSize,
            weight: 500,
            fill: C.soft,
            maxW: colW,
        }),
    );

    const bandTop = hookTop + hookH + 16;
    const bandH = bandBottom - bandTop;
    if (c.axes) {
        const r = Math.max(90, Math.min(150, (bandH - 200) / 2));
        ops.push({
            t: "text",
            x: W / 2,
            y: bandTop + 14,
            s: c.fingerprintHeading,
            size: 17,
            weight: 600,
            fill: C.muted,
            align: "center",
        });
        radar(ctx, c, W / 2, bandTop + 14 + 104 + r, r, 1.25);
    } else {
        languageRows(ctx, c, pad, bandTop + 30, colW, 1.3);
    }

    statsRow(ctx, c, pad, statsTop, colW, 140, 20, 1.3);

    if (c.weeks) skyline(ctx, c, pad, 1140, colW, 74, 1.25);
    else if (c.axes) languageBar(ctx, c, pad, 1130, colW, 1.25);
    footer(ctx, c, pad, W - pad, H - 50, host, 1.15);
}

export function buildCardScene(
    content: CardContent,
    format: CardFormat,
    measure: Measure,
    host: string,
): Scene {
    const { w: W, h: H } = CARD_SIZES[format];
    const ctx: Ctx = { m: measure, ops: [], W, H };
    if (format === "landscape") landscape(ctx, content, host);
    else portrait(ctx, content, host);
    return { width: W, height: H, ops: ctx.ops };
}
