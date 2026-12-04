"use client";

import { useRewindStore } from "@/store/rewind-store";
import { RequireRewind } from "@/components/RequireRewind";
import { HighlightCard } from "@/components/rewind/HighlightCard";
import { InsightsPanel } from "@/components/rewind/InsightsWidgets";
import { SharePanel } from "@/components/rewind/SharePanel";

export default function InsightsPage() {
    const { data, insights } = useRewindStore();

    return (
        <RequireRewind>
            {data ? (
                <main className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
                    <header>
                        <h1 className="text-3xl font-semibold tracking-tight">Insights</h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Your share card is ready. Copy it, download it, or add an AI voice to
                            rewrite its persona and hook, with the evidence behind each line. Review
                            everything before you post.
                        </p>
                    </header>
                    <HighlightCard data={data} insights={insights} />
                    <InsightsPanel data={data} />
                    <SharePanel data={data} insights={insights} />
                </main>
            ) : null}
        </RequireRewind>
    );
}
