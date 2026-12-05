import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Panel, StudioTabs, ChoiceButton, GhButton } from "./primitives";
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
        output.significantAchievements.every((item) => typeof item === "string") &&
        Array.isArray(output.areasOfGrowth) &&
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
    const [tab, setTab] = useState<"overview" | "highlights" | "coding">("overview");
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

    return (
        <Panel className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <ToneSelector tone={tone} onChange={setTone} disabled={loading} />
                <GhButton variant="primary" size="sm" onClick={generate} disabled={loading}>
                    {loading ? <Loader2 className="size-3.5 animate-spin" /> : null}
                    {loading ? "Generating…" : insights ? "Regenerate" : "Generate"}
                </GhButton>
            </div>
            {insightsError ? <p className="text-xs text-destructive">{insightsError}</p> : null}
            <StudioTabs
                tabs={[
                    { id: "overview", label: "Overview" },
                    { id: "highlights", label: "Highlights & Growth" },
                    { id: "coding", label: "Coding Style" },
                ]}
                value={tab}
                onChange={setTab}
            />
            {!insights ? (
                <p className="text-sm text-muted-foreground">
                    Generate a written recap of your GitHub activity for {data.year}.
                </p>
            ) : tab === "overview" ? (
                <div>
                    <h2 className="text-balance text-xl font-semibold sm:text-2xl">
                        {insights.headline}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {insights.yearlyOverview}
                    </p>
                    {insights.caveat ? (
                        <p className="mt-3 rounded-md border border-border bg-elevated/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                            <span className="font-medium text-foreground">
                                A note on the data:{" "}
                            </span>
                            {insights.caveat}
                        </p>
                    ) : null}
                </div>
            ) : tab === "highlights" ? (
                <div className="grid gap-6 sm:grid-cols-2">
                    <section>
                        <h3 className="text-sm font-medium text-foreground">Highlights</h3>
                        {insights.significantAchievements.length ? (
                            <ul className="mt-2 divide-y divide-border text-sm">
                                {insights.significantAchievements.map((item, i) => (
                                    <li key={i} className="py-2.5 text-muted-foreground first:pt-0">
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-2 text-sm text-muted-foreground">
                                No highlights could be drawn from these numbers.
                            </p>
                        )}
                    </section>
                    <section>
                        <h3 className="text-sm font-medium text-foreground">Areas of growth</h3>
                        {insights.areasOfGrowth.length ? (
                            <ul className="mt-2 divide-y divide-border text-sm">
                                {insights.areasOfGrowth.map((item, i) => (
                                    <li key={i} className="py-2.5 text-muted-foreground first:pt-0">
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-2 text-sm text-muted-foreground">
                                No growth areas could be drawn from these numbers.
                            </p>
                        )}
                    </section>
                </div>
            ) : (
                <section>
                    <h3 className="text-sm font-medium text-foreground">Coding style</h3>
                    {insights.codingStyle ? (
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                            {insights.codingStyle}
                        </p>
                    ) : (
                        <p className="mt-2 text-sm text-muted-foreground">
                            Not enough data to describe a coding style.
                        </p>
                    )}
                </section>
            )}
        </Panel>
    );
}
