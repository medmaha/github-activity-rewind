import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Panel, PanelHeader, Chip, ChoiceButton, GhButton } from "./primitives";
import { buildInsightFacts } from "@/lib/insight-facts";
import { buildCardContent } from "@/lib/card-content";
import type { InsightsInput } from "@/lib/rewind-schemas";
import type { AiInsights, RewindData } from "@/lib/rewind-types";
import { useRewindStore } from "@/store/rewind-store";

function isAiInsights(value: unknown): value is AiInsights {
    if (!value || typeof value !== "object") return false;
    const output = value as Record<string, unknown>;
    return (
        typeof output.personaTitle === "string" &&
        typeof output.headline === "string" &&
        typeof output.yearlyOverview === "string" &&
        Array.isArray(output.significantAchievements) &&
        output.significantAchievements.length === 3 &&
        output.significantAchievements.every((item) => typeof item === "string") &&
        Array.isArray(output.areasOfGrowth) &&
        output.areasOfGrowth.length === 3 &&
        output.areasOfGrowth.every((item) => typeof item === "string") &&
        typeof output.codingStyle === "string" &&
        typeof output.shareCaption === "string" &&
        (output.highlightCard === undefined || isGeneratedCard(output.highlightCard)) &&
        (output.socialPosts === undefined || isGeneratedSocialPosts(output.socialPosts)) &&
        (output.caveat === undefined || typeof output.caveat === "string") &&
        (output.achievementEvidence === undefined ||
            (Array.isArray(output.achievementEvidence) &&
                output.achievementEvidence.every(
                    (evidence) =>
                        Array.isArray(evidence) &&
                        evidence.every((item) => typeof item === "string"),
                ))) &&
        (output.growthEvidence === undefined ||
            (Array.isArray(output.growthEvidence) &&
                output.growthEvidence.every(
                    (evidence) =>
                        Array.isArray(evidence) &&
                        evidence.every((item) => typeof item === "string"),
                )))
    );
}

type Tone = InsightsInput["tone"];

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGeneratedCard(value: unknown): value is NonNullable<AiInsights["highlightCard"]> {
    if (!isRecord(value)) return false;
    return (
        typeof value.personaTitle === "string" &&
        typeof value.headline === "string" &&
        typeof value.eyebrow === "string" &&
        Array.isArray(value.statLabels) &&
        value.statLabels.length === 3 &&
        value.statLabels.every((label) => typeof label === "string") &&
        Array.isArray(value.axisLabels) &&
        value.axisLabels.every((label) => typeof label === "string") &&
        typeof value.languagesHeading === "string" &&
        typeof value.fingerprintHeading === "string" &&
        typeof value.weeklyChartHint === "string" &&
        typeof value.peakPrefix === "string" &&
        typeof value.footerCtaPrefix === "string"
    );
}

function isGeneratedSocialPosts(value: unknown): value is NonNullable<AiInsights["socialPosts"]> {
    if (!isRecord(value)) return false;
    return ["linkedin", "twitter", "facebook", "instagram"].every(
        (platform) => typeof value[platform] === "string",
    );
}

const TONES: { id: Tone; label: string; hint: string }[] = [
    { id: "professional", label: "Professional", hint: "Calm and precise. Safe for LinkedIn." },
    { id: "playful", label: "Playful", hint: "A perceptive friend, a little wry." },
    { id: "roast", label: "Roast", hint: "Affectionate teasing about your own numbers." },
];

function toInsightsInput(data: RewindData, tone: Tone): InsightsInput {
    const card = buildCardContent(data);
    return {
        login: data.profile.login,
        year: data.year,
        tone,
        facts: buildInsightFacts(data),
        cardContext: {
            stats: card.stats,
            axes: card.axes ?? [],
            hasPeak: card.peak !== null,
        },
    };
}

function ToneSelector({
    tone,
    onChange,
    disabled,
}: {
    tone: Tone;
    onChange: (tone: Tone) => void;
    disabled?: boolean;
}) {
    return (
        <div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Tone">
                {TONES.map((t) => (
                    <ChoiceButton
                        key={t.id}
                        active={tone === t.id}
                        disabled={disabled}
                        onClick={() => onChange(t.id)}
                    >
                        {t.label}
                    </ChoiceButton>
                ))}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
                {TONES.find((t) => t.id === tone)?.hint}
            </p>
        </div>
    );
}

export function InsightsPanel({ data }: { data: RewindData }) {
    const [tone, setTone] = useState<Tone>("playful");
    const {
        insights,
        insightsStatus,
        insightsError,
        startInsights,
        setInsights,
        setInsightsError,
    } = useRewindStore();
    const loading = insightsStatus === "loading";

    async function generate() {
        startInsights();
        try {
            const response = await fetch("/api/insights", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(toInsightsInput(data, tone)),
            });
            let result: unknown;
            try {
                result = await response.json();
            } catch {
                throw new Error("The insights service returned an invalid response.");
            }
            if (!response.ok) {
                const error =
                    result && typeof result === "object" && "error" in result
                        ? result.error
                        : undefined;
                throw new Error(typeof error === "string" ? error : "Could not generate insights.");
            }
            if (
                !result ||
                typeof result !== "object" ||
                !("insights" in result) ||
                !isAiInsights(result.insights)
            ) {
                throw new Error("The insights service returned an invalid response.");
            }
            setInsights(result.insights);
            toast.success("Summary generated");
        } catch (error) {
            const message = error instanceof Error ? error.message : "Could not generate insights";
            setInsightsError(message);
            toast.error(message);
        }
    }

    if (!insights) {
        return (
            <Panel className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h3 className="text-sm font-semibold">Written recap</h3>
                    <p className="mt-0.5 max-w-2xl text-xs text-muted-foreground">
                        Generate a custom headline and short summary from your stats.
                    </p>
                    <div className="mt-3">
                        <ToneSelector tone={tone} onChange={setTone} disabled={loading} />
                    </div>
                    {insightsError ? (
                        <p className="mt-1.5 text-xs text-destructive">{insightsError}</p>
                    ) : null}
                </div>
                <GhButton onClick={generate} disabled={loading} className="w-full sm:w-auto">
                    {loading ? <Loader2 className="size-4 animate-spin" /> : null}
                    {loading ? "Generating…" : "Generate summary"}
                </GhButton>
            </Panel>
        );
    }

    return (
        <div className="grid gap-3 lg:grid-cols-2">
            <Panel className="lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Chip tone="primary">{insights.personaTitle}</Chip>
                    <GhButton variant="ghost" size="sm" onClick={generate} disabled={loading}>
                        {loading ? <Loader2 className="size-3.5 animate-spin" /> : null}
                        {loading ? "Generating…" : "Regenerate"}
                    </GhButton>
                </div>
                <div className="mt-3">
                    <ToneSelector tone={tone} onChange={setTone} disabled={loading} />
                </div>
                {insightsError ? (
                    <p className="mt-2 text-xs text-destructive">{insightsError}</p>
                ) : null}
                <h2 className="mt-3 text-balance text-xl font-semibold sm:text-2xl">
                    {insights.headline}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {insights.yearlyOverview}
                </p>
                {insights.caveat ? (
                    <p className="mt-3 rounded-md border border-border bg-elevated/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                        <span className="font-medium text-foreground">A note on the data: </span>
                        {insights.caveat}
                    </p>
                ) : null}
            </Panel>

            <Panel className="flex h-80 min-h-0 flex-col">
                <PanelHeader title="Highlights" />
                {insights.significantAchievements.length ? (
                    <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto text-sm">
                        {insights.significantAchievements.map((item, i) => (
                            <li key={i} className="py-2 text-muted-foreground first:pt-0">
                                {item}
                                {insights.achievementEvidence?.[i]?.length ? (
                                    <span className="mt-1.5 block text-xs leading-relaxed text-muted-foreground/75">
                                        Based on: {insights.achievementEvidence[i]?.join(" ")}
                                    </span>
                                ) : null}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="min-h-0 flex-1 overflow-y-auto text-sm text-muted-foreground">
                        No highlights could be drawn from these numbers.
                    </p>
                )}
            </Panel>

            <Panel className="flex h-80 min-h-0 flex-col">
                <PanelHeader title="Areas of growth" />
                {insights.areasOfGrowth.length ? (
                    <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto text-sm">
                        {insights.areasOfGrowth.map((item, i) => (
                            <li key={i} className="py-2.5 text-muted-foreground first:pt-0">
                                {item}
                                {insights.growthEvidence?.[i]?.length ? (
                                    <span className="mt-1.5 block text-xs leading-relaxed text-muted-foreground/75">
                                        Based on: {insights.growthEvidence[i]?.join(" ")}
                                    </span>
                                ) : null}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="min-h-0 flex-1 overflow-y-auto text-sm text-muted-foreground">
                        No growth areas could be drawn from these numbers.
                    </p>
                )}
            </Panel>

            <Panel className="lg:col-span-2">
                <PanelHeader title="Coding style" />
                {insights.codingStyle ? (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                        {insights.codingStyle}
                    </p>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        Not enough data to describe a coding style.
                    </p>
                )}
            </Panel>
        </div>
    );
}
