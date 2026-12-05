"use client";

import { PageTitle } from "@/components/PageTitle";
import { RequireRewind } from "@/components/RequireRewind";
import { CoveragePanel } from "@/components/rewind/CoveragePanel";
import { FingerprintPanel } from "@/components/rewind/FingerprintPanel";
import { StoryView } from "@/components/rewind/Storyview";
import { useRewindStore } from "@/store/rewind-store";

export default function StoriesPage() {
    const data = useRewindStore((state) => state.data);

    return (
        <RequireRewind>
            {data ? (
                <main className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6 sm:py-12">
                    <PageTitle title="Stories">
                        Weekly highlights and activity patterns from your contribution calendar.
                    </PageTitle>
                    <FingerprintPanel data={data} />
                    <StoryView data={data} />
                    <CoveragePanel data={data} />
                </main>
            ) : null}
        </RequireRewind>
    );
}
