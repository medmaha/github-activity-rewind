"use client";

import { useRewindStore } from "@/store/rewind-store";
import { RequireRewind } from "@/components/RequireRewind";
import { HighlightCard } from "@/components/rewind/HighlightCard";
import { InsightGenerator, InsightsPanel } from "@/components/rewind/InsightsWidgets";
import { SharePanel } from "@/components/rewind/SharePanel";

export default function InsightsPage() {
    const { insights } = useRewindStore();

    return (
        <RequireRewind
            render={({ data }) => (
                <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-4">
                    <InsightGenerator data={data} />
                    <div className="grid items-start gap-4 lg:grid-cols-[1.05fr_0.95fr]">
                        <div className="space-y-4">
                            <InsightsPanel data={data} />
                            <SharePanel data={data} insights={insights} />
                        </div>
                        <div className="lg:sticky lg:top-20">
                            <HighlightCard data={data} insights={insights} />
                        </div>
                    </div>
                </main>
            )}
        />
    );
}
