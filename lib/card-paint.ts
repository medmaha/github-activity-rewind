import {
    fontString,
    type FontSpec,
    type Gradient,
    type Measure,
    type Op,
    type Paint,
    type Scene,
} from "./card-scene";

/** Canvas painter for a card scene. Browser only; the layout itself lives in card-scene.ts. */

export function makeMeasure(ctx: CanvasRenderingContext2D): Measure {
    return (text: string, font: FontSpec) => {
        ctx.font = fontString(font);
        return ctx.measureText(text).width + (font.ls ?? 0) * text.length;
    };
}

function rgba(hex: string, alpha: number) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function roundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
) {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
}

function toStyle(ctx: CanvasRenderingContext2D, paint: Paint): string | CanvasGradient {
    if (typeof paint === "string") return paint;
    const g: Gradient = paint;
    const grad = ctx.createLinearGradient(g.x1, g.y1, g.x2, g.y2);
    for (const [at, color] of g.stops) grad.addColorStop(at, color);
    return grad;
}

function paintOp(ctx: CanvasRenderingContext2D, op: Op, avatar: HTMLImageElement | null) {
    ctx.save();
    ctx.globalAlpha = "alpha" in op && op.alpha !== undefined ? op.alpha : 1;
    switch (op.t) {
        case "rect": {
            roundRectPath(ctx, op.x, op.y, op.w, op.h, op.r ?? 0);
            if (op.fill) {
                ctx.fillStyle = toStyle(ctx, op.fill);
                ctx.fill();
            }
            if (op.stroke) {
                ctx.strokeStyle = op.stroke;
                ctx.lineWidth = op.lw ?? 1;
                ctx.stroke();
            }
            break;
        }
        case "text": {
            ctx.font = fontString({ size: op.size, weight: op.weight, mono: op.mono });
            ctx.fillStyle = op.fill;
            ctx.textAlign = op.align ?? "left";
            ctx.textBaseline = "alphabetic";
            if ("letterSpacing" in ctx)
                (ctx as unknown as { letterSpacing: string }).letterSpacing = `${op.ls ?? 0}px`;
            ctx.fillText(op.s, op.x, op.y);
            break;
        }
        case "poly": {
            ctx.beginPath();
            op.pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
            ctx.closePath();
            if (op.fill) {
                ctx.fillStyle = op.fill;
                ctx.fill();
            }
            if (op.stroke) {
                ctx.strokeStyle = op.stroke;
                ctx.lineWidth = op.lw ?? 1;
                ctx.lineJoin = "round";
                ctx.stroke();
            }
            break;
        }
        case "line": {
            ctx.beginPath();
            ctx.moveTo(op.x1, op.y1);
            ctx.lineTo(op.x2, op.y2);
            ctx.strokeStyle = op.stroke;
            ctx.lineWidth = op.lw;
            ctx.stroke();
            break;
        }
        case "circle": {
            ctx.beginPath();
            ctx.arc(op.x, op.y, op.r, 0, Math.PI * 2);
            if (op.fill) {
                ctx.fillStyle = op.fill;
                ctx.fill();
            }
            if (op.stroke) {
                ctx.strokeStyle = op.stroke;
                ctx.lineWidth = op.lw ?? 1;
                ctx.stroke();
            }
            break;
        }
        case "glow": {
            const g = ctx.createRadialGradient(op.x, op.y, 0, op.x, op.y, op.r);
            g.addColorStop(0, rgba(op.color, op.alpha));
            g.addColorStop(1, rgba(op.color, 0));
            ctx.globalAlpha = 1;
            ctx.fillStyle = g;
            ctx.fillRect(op.x - op.r, op.y - op.r, op.r * 2, op.r * 2);
            break;
        }
        case "avatar": {
            const radius = 14 * (op.size / 56);
            roundRectPath(ctx, op.x, op.y, op.size, op.size, radius);
            if (avatar) {
                ctx.save();
                ctx.clip();
                ctx.drawImage(avatar, op.x, op.y, op.size, op.size);
                ctx.restore();
            } else {
                const g = ctx.createLinearGradient(op.x, op.y, op.x + op.size, op.y + op.size);
                g.addColorStop(0, "#2f81f7");
                g.addColorStop(1, "#a371f7");
                ctx.fillStyle = g;
                ctx.fill();
                ctx.font = fontString({ size: op.size * 0.5, weight: 800 });
                ctx.fillStyle = "#ffffff";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(op.initial, op.x + op.size / 2, op.y + op.size / 2 + 1);
            }
            roundRectPath(ctx, op.x, op.y, op.size, op.size, radius);
            ctx.strokeStyle = "#30363d";
            ctx.lineWidth = 2;
            ctx.stroke();
            break;
        }
    }
    ctx.restore();
}

export function paintScene(
    ctx: CanvasRenderingContext2D,
    scene: Scene,
    avatar: HTMLImageElement | null,
) {
    ctx.clearRect(0, 0, scene.width, scene.height);
    for (const op of scene.ops) paintOp(ctx, op, avatar);
}
