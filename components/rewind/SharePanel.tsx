import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Panel, PanelHeader, ChoiceButton, GhButton } from "./primitives";
import { PLATFORMS, buildShareText, clamp, shareUrl, type Platform } from "@/lib/rewind-share";
import type { AiInsights, RewindData } from "@/lib/rewind-types";
import { cn } from "@/lib/utils";

export function SharePanel({ data, insights }: { data: RewindData; insights?: AiInsights | null }) {
    const [platform, setPlatform] = useState<Platform>("linkedin");
    const [aiVersion, setAIVersion] = useState(false);
    const [copied, setCopied] = useState(false);

    const meta = PLATFORMS[platform];
    const standardText = useMemo(
        () =>
            buildShareText(
                data,
                insights,
                platform,
                typeof window !== "undefined" ? window.location.origin : undefined,
            ),
        [data, insights, platform],
    );
    const aiCaption = insights?.socialPosts?.[platform]?.trim();
    const text = aiVersion && aiCaption ? clamp(aiCaption, meta.limit) : standardText;
    const link = shareUrl(platform, text, data.profile.htmlUrl);

    async function copy() {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            toast.success(`${meta.label} caption copied`);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            toast.error("Clipboard not available");
        }
    }

    return (
        <Panel data-tour="share-panel">
            <PanelHeader
                title="Share your rewind"
                hint="Captions that match your card. Paste them next to the image."
            />

            <div className="flex flex-wrap gap-2">
                {(Object.keys(PLATFORMS) as Platform[]).map((key) => (
                    <ChoiceButton
                        key={key}
                        active={platform === key}
                        onClick={() => setPlatform(key)}
                    >
                        {PLATFORMS[key].label}
                    </ChoiceButton>
                ))}
            </div>

            <div
                className="mt-3 flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Caption version"
            >
                <ChoiceButton
                    variant="ghost"
                    active={!aiVersion}
                    onClick={() => setAIVersion(false)}
                >
                    Summary
                </ChoiceButton>
                <ChoiceButton
                    active={aiVersion}
                    disabled={!aiCaption}
                    variant="ghost"
                    onClick={() => setAIVersion(true)}
                >
                    Generated
                </ChoiceButton>
                {!aiCaption ? (
                    <span className="text-xs text-muted-foreground">
                        Generate an AI recap above to unlock generated captions.
                    </span>
                ) : null}
            </div>

            <textarea
                readOnly
                value={text}
                rows={9}
                aria-label={`${meta.label} caption`}
                className="mt-3 w-full resize-none rounded-md border max-md:text-base! border-border bg-background p-3 font-mono text-xs leading-relaxed text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            />

            <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                    className={cn(
                        "font-mono text-xs",
                        text.length > meta.limit ? "text-attention" : "text-muted-foreground",
                    )}
                >
                    {text.length.toLocaleString("en-US")} / {meta.limit.toLocaleString("en-US")}
                </span>
                <span className="text-xs text-muted-foreground">{meta.note}</span>
                <div className="ml-auto flex gap-2">
                    <GhButton variant="outline" size="sm" onClick={copy}>
                        {copied ? "Copied" : "Copy"}
                    </GhButton>
                    {link ? (
                        <GhButton
                            size="sm"
                            onClick={() => window.open(link, "_blank", "noopener,noreferrer")}
                        >
                            Open {meta.label}
                        </GhButton>
                    ) : (
                        <span className="self-center text-xs text-muted-foreground">
                            Copy the caption, then upload the card.
                        </span>
                    )}
                </div>
            </div>
        </Panel>
    );
}
