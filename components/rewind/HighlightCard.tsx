import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Panel, PanelHeader, ChoiceButton, GhButton } from "./primitives";
import { buildCardContent } from "@/lib/card-content";
import { makeMeasure, paintScene } from "@/lib/card-paint";
import { CARD_SIZES, buildCardScene, type CardFormat } from "@/lib/card-scene";
import type { AiInsights, RewindData } from "@/lib/rewind-types";
import { cn } from "@/lib/utils";

async function loadAvatar(url: string): Promise<HTMLImageElement | null> {
    if (!url) return null;
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = `${url}${url.includes("?") ? "&" : "?"}s=200`;
    });
}

const FORMATS = Object.keys(CARD_SIZES) as CardFormat[];

/** The share card keeps its measured data fixed while allowing AI-generated copy. */
export function HighlightCard({
    data,
    insights,
}: {
    data: RewindData;
    insights?: AiInsights | null;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const avatarCache = useRef<{ url: string; img: HTMLImageElement | null } | null>(null);
    const drawId = useRef(0);
    const [format, setFormat] = useState<CardFormat>("landscape");
    const [rendering, setRendering] = useState(true);
    const [copied, setCopied] = useState(false);

    const hasAiCard = useMemo(() => {
        return (
            !!insights?.highlightCard &&
            typeof insights.highlightCard.personaTitle === "string" &&
            typeof insights.highlightCard.headline === "string" &&
            Array.isArray(insights.highlightCard.statLabels) &&
            insights.highlightCard.statLabels.length === 3 &&
            Array.isArray(insights.highlightCard.axisLabels) &&
            typeof insights.highlightCard.eyebrow === "string" &&
            typeof insights.highlightCard.languagesHeading === "string" &&
            typeof insights.highlightCard.fingerprintHeading === "string" &&
            typeof insights.highlightCard.weeklyChartHint === "string" &&
            typeof insights.highlightCard.peakPrefix === "string" &&
            typeof insights.highlightCard.footerCtaPrefix === "string"
        );
    }, [insights]);

    const [aiVersion, setAIVersion] = useState(hasAiCard);

    const content = useMemo(
        () => buildCardContent(data, aiVersion ? insights : null),
        [data, insights, aiVersion],
    );
    const size = CARD_SIZES[format];

    const draw = useCallback(async () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const id = ++drawId.current;
        setRendering(true);

        if (avatarCache.current?.url !== content.avatarUrl) {
            avatarCache.current = {
                url: content.avatarUrl,
                img: await loadAvatar(content.avatarUrl),
            };
        }
        if (id !== drawId.current) return; // a newer draw superseded this one

        canvas.width = size.w;
        canvas.height = size.h;
        const scene = buildCardScene(content, format, makeMeasure(ctx), window.location.host);
        paintScene(ctx, scene, avatarCache.current?.img ?? null);
        setRendering(false);
    }, [content, format, size.w, size.h]);

    useEffect(() => {
        void draw();
    }, [draw]);

    useEffect(() => {
        if (insights?.highlightCard) {
            setAIVersion(hasAiCard);
        }
    }, [insights?.highlightCard]);

    const toBlob = () =>
        new Promise<Blob | null>((resolve) => {
            const canvas = canvasRef.current;
            if (!canvas) return resolve(null);
            try {
                canvas.toBlob((blob) => resolve(blob), "image/png");
            } catch {
                resolve(null);
            }
        });

    const fileName = `github-rewind-${data.profile.login}-${data.year}-${format}.png`;

    async function download() {
        const blob = await toBlob();
        if (!blob) return toast.error("Could not export the card image");
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast.success("Card downloaded");
    }

    async function copyImage() {
        const blob = await toBlob();
        if (!blob || typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
            return toast.error("Copying images isn't supported here. Use Download instead.");
        }
        try {
            await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
            setCopied(true);
            toast.success("Card copied. Paste it straight into your post.");
            setTimeout(() => setCopied(false), 1800);
        } catch {
            toast.error("Could not copy the image. Use Download instead.");
        }
    }

    const [canShareFiles, setCanShareFiles] = useState(false);
    useEffect(() => {
        setCanShareFiles(
            typeof navigator !== "undefined" &&
                typeof navigator.canShare === "function" &&
                typeof File !== "undefined",
        );
    }, []);

    async function share() {
        const blob = await toBlob();
        if (!blob) return toast.error("Could not export the card image");
        const file = new File([blob], fileName, { type: "image/png" });
        if (!navigator.canShare?.({ files: [file] }))
            return toast.error("Sharing files isn't supported here.");
        try {
            await navigator.share({
                files: [file],
                title: `${content.name}'s ${data.year} GitHub Rewind`,
                text: `${content.persona}. ${content.line}`,
            });
        } catch {
            // The user closed the share sheet: nothing to report.
        }
    }

    return (
        <Panel data-tour="highlight-card">
            <PanelHeader
                title="Your share card"
                hint={size.hint}
                action={
                    <div className="flex flex-wrap items-center gap-2">
                        <GhButton
                            variant="outline"
                            size="sm"
                            onClick={copyImage}
                            disabled={rendering}
                        >
                            {copied ? "Copied" : "Copy image"}
                        </GhButton>
                        {canShareFiles ? (
                            <GhButton
                                variant="outline"
                                size="sm"
                                onClick={share}
                                disabled={rendering}
                            >
                                Share
                            </GhButton>
                        ) : null}
                        <GhButton size="sm" onClick={download} disabled={rendering}>
                            {rendering ? <Loader2 className="size-3.5 animate-spin" /> : null}
                            Download PNG
                        </GhButton>
                    </div>
                }
            />

            <div
                className="mb-3 flex justify-between gap-2 sm:gap-4"
                role="group"
                aria-label="Card format"
            >
                <div className="flex-1 flex flex-wrap gap-2 sm:gap-4">
                    {FORMATS.map((key) => (
                        <ChoiceButton
                            variant="ghost"
                            key={key}
                            active={format === key}
                            onClick={() => setFormat(key)}
                        >
                            {CARD_SIZES[key].label}
                        </ChoiceButton>
                    ))}
                </div>
                <ChoiceButton
                    active={aiVersion}
                    disabled={!hasAiCard}
                    variant="ghost"
                    className="w-max"
                    title={!hasAiCard ? "Generate an AI recap above to unlock the AI card." : ""}
                    onClick={() => setAIVersion((p) => !p)}
                >
                    Custom copy
                </ChoiceButton>
            </div>

            <div
                className={cn(
                    "overflow-hidden rounded-md border border-border bg-background",
                    format === "portrait" && "mx-auto max-w-115",
                )}
            >
                <canvas
                    ref={canvasRef}
                    className="block h-auto w-full"
                    role="img"
                    aria-label={`GitHub Rewind ${data.year} share card for ${data.profile.login}: ${content.persona}`}
                />
            </div>
            {!content.weeks ? (
                <p className="mt-3 text-xs text-muted-foreground">
                    Add a GitHub token to include your full-year activity chart and fingerprint.
                </p>
            ) : null}
        </Panel>
    );
}
