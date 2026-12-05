"use client";

import { useState } from "react";
import { PageTitle } from "@/components/PageTitle";
import { RequireRewind } from "@/components/RequireRewind";
import { CoveragePanel } from "@/components/rewind/CoveragePanel";
import { FingerprintPanel } from "@/components/rewind/FingerprintPanel";
import { StoryView } from "@/components/rewind/Storyview";
import { StudioTabs } from "@/components/rewind/primitives";
import { useRewindStore } from "@/store/rewind-store";

type StoriesTab = "chapters" | "fingerprint" | "coverage";

export default function StoriesPage() {
    const data = useRewindStore((state) => state.data);
    const [tab, setTab] = useState<StoriesTab>("chapters");

    return (
        <RequireRewind>
            {data ? (
                <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6 sm:py-8">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                        <PageTitle title="Stories">
                            Key moments, coding rhythm, and data sources for {data.year}.
                        </PageTitle>
                        <StudioTabs
                            value={tab}
                            onChange={setTab}
                            tabs={[
                                { id: "chapters", label: "Chapters" },
                                { id: "fingerprint", label: "Fingerprint" },
                                { id: "coverage", label: "Data Sources" },
                            ]}
                        />
                    </div>

                    {tab === "chapters" ? <StoryView data={data} /> : null}
                    {tab === "fingerprint" ? <FingerprintPanel data={data} /> : null}
                    {tab === "coverage" ? <CoveragePanel data={data} /> : null}
                </main>
            ) : null}
        </RequireRewind>
    );
}
