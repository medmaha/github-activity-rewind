import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Panel, StudioTabs, ChoiceButton, GhButton } from "./primitives";
import type { RewindData } from "@/lib/rewind-types";
import { useRewindStore } from "@/store/rewind-store";
import { Tone } from "@/store/utils";
import { formatDistanceToNow } from "date-fns";

const TONES: { id: Tone; label: string; hint: string }[] = [
    { id: "professional", label: "Professional", hint: "Calm and precise. Safe for LinkedIn." },
    { id: "playful", label: "Playful", hint: "A perceptive friend, a little wry." },
    { id: "roast", label: "Roast", hint: "Affectionate teasing about your own numbers." },
];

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
                <StudioTabs tabs={TONES} onChange={onChange} value={tone} disabled={disabled} />
            </div>
            <p className="mt-1.5 ml-1.5 tracking-wide text-xs text-muted-foreground">
                <strong className="">Tone:</strong>&nbsp; {TONES.find((t) => t.id === tone)?.hint}
            </p>
        </div>
    );
}

export function InsightGenerator({ data }: { data: RewindData }) {
    const [tone, setTone] = useState<Tone>("playful");
    const { insights, insightsStatus, insightsError, generateInsight } = useRewindStore();

    async function generate() {
        const t = TONES.find((t) => t.id === tone);
        if (!t) return;
        generateInsight({ tone, data });
    }

    const loading = insightsStatus === "loading";

    return (
        <Panel data-tour="insights-generator">
            <div className="flex flex-wrap justify-between gap-3">
                <ToneSelector tone={tone} onChange={setTone} disabled={loading} />
                <GhButton
                    variant={insights ? "outline" : "primary"}
                    size="sm"
                    onClick={generate}
                    disabled={loading}
                >
                    {loading ? <Loader2 className="size-3.5 animate-spin" /> : null}
                    {loading ? "Generating…" : insights ? "Regenerate" : "Generate"}
                </GhButton>
            </div>
            {!loading && insightsError ? (
                <p className="text-sm text-destructive mt-5 pl-1">{insightsError}</p>
            ) : null}

            {!loading && !insightsError && !insights && (
                <p className="text-sm text-muted-foreground mt-5 pl-1">
                    Generate a written recap of your GitHub activity for{" "}
                    <strong>{data.year}</strong>.
                </p>
            )}
            {!loading && !insightsError && insights && (
                <p className="text-sm text-green-500 mt-5 pl-1">
                    AI-powered insights are ready{" "}
                    <span className="text-muted-foreground">
                        - Generated{" "}
                        {formatDistanceToNow(insights.generatedAtTimestamp, { addSuffix: true })}
                    </span>
                </p>
            )}
            {loading && (
                <p className="text-sm text-muted-foreground pl-1 mt-5 animate-pulse">
                    <strong>AI-Insights</strong> are being {insights ? "regenerated" : "generated"}.
                    Please wait a moment...
                </p>
            )}
        </Panel>
    );
}

export function InsightsPanel({ data }: { data: RewindData }) {
    const [tab, setTab] = useState<"overview" | "highlights" | "coding">("overview");
    const { insights } = useRewindStore();

    if (!insights) return null;

    return (
        <Panel className="space-y-4">
            <StudioTabs
                tabs={[
                    { id: "overview", label: "Overview" },
                    { id: "highlights", label: "Highlights & Growth" },
                    { id: "coding", label: "Coding Style" },
                ]}
                value={tab}
                onChange={setTab}
            />
            {tab === "overview" ? (
                <div>
                    <h2 className="text-balance text-xl font-semibold sm:text-[20px]">
                        {insights.headline}
                    </h2>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
                        {insights.yearlyOverview}
                    </p>
                    {insights.caveat ? (
                        <p className="mt-3 rounded-md border border-border bg-background px-3 py-2 text-[12.5px] leading-relaxed text-muted-foreground">
                            <span className="font-medium text-foreground">
                                A note on the data:{" "}
                            </span>
                            {insights.caveat}
                        </p>
                    ) : null}
                </div>
            ) : tab === "highlights" ? (
                <div className="grid gap-1 sm:grid-cols-2">
                    <section className="bg-background p-2 rounded-lg">
                        <h3 className="text-sm font-medium text-foreground">Highlights</h3>
                        {insights.significantAchievements.length ? (
                            <ul className="mt-2 divide-y divide-border text-[13.5px]">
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
                    <section className="bg-background p-2 rounded-lg">
                        <h3 className="text-sm font-medium text-foreground">Areas of growth</h3>
                        {insights.areasOfGrowth.length ? (
                            <ul className="mt-2 divide-y divide-border text-[13.5px]">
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
                    <h3 className="text-balance text-xl font-semibold sm:text-[20px]">
                        Coding style
                    </h3>
                    <div className="mt-2 bg-background p-2 rounded-lg">
                        {insights.codingStyle ? (
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                {insights.codingStyle}
                            </p>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                Not enough data to describe a coding style.
                            </p>
                        )}
                    </div>
                </section>
            )}
        </Panel>
    );
}
