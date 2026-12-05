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
                        Download a shareable card or generate a written recap to post alongside it.
                    </PageTitle>
                    <InsightsPanel data={data} />
                    <HighlightCard data={data} insights={insights} />
                    <SharePanel data={data} insights={insights} />
                </main>
            ) : null}
        </RequireRewind>
    );
}
