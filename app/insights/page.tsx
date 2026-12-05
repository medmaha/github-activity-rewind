"use client";

import { useRewindStore } from "@/store/rewind-store";
import { PageTitle } from "@/components/PageTitle";
import { RequireRewind } from "@/components/RequireRewind";
import { HighlightCard } from "@/components/rewind/HighlightCard";
import { InsightsPanel } from "@/components/rewind/InsightsWidgets";
import { SharePanel } from "@/components/rewind/SharePanel";

export default function InsightsPage() {
    const { data, insights } = useRewindStore();

    return (
        <RequireRewind>
            {data ? (
                <main className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6 sm:py-12">
                    <PageTitle title="Insights">
                        Download or copy the card below. The AI summary is optional: it rewrites the
                        card&apos;s title and hook from the same numbers. Read it before you post.
                    </PageTitle>
                    <HighlightCard data={data} insights={insights} />
                    <InsightsPanel data={data} />
                    <SharePanel data={data} insights={insights} />
                </main>
            ) : null}
        </RequireRewind>
    );
}
