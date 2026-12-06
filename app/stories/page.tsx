"use client";

import { useEffect, useState } from "react";
import { PageTitle } from "@/components/PageTitle";
import { RequireRewind } from "@/components/RequireRewind";
import { CoveragePanel } from "@/components/rewind/CoveragePanel";
import { FingerprintPanel } from "@/components/rewind/FingerprintPanel";
import { StoryView } from "@/components/rewind/Storyview";
import { StudioTabs } from "@/components/rewind/primitives";

type StoriesTab = "chapters" | "fingerprint" | "coverage";

export default function StoriesPage() {
    const [tab, setTab] = useState<StoriesTab>("chapters");

    useEffect(() => {
        const onTab = (e: Event) => {
            const next = (e as CustomEvent<StoriesTab>).detail;
            if (next === "chapters" || next === "fingerprint" || next === "coverage") {
                setTab(next);
            }
        };
        window.addEventListener("rewind:stories-tab", onTab);
        return () => window.removeEventListener("rewind:stories-tab", onTab);
    }, []);

    return (
        <RequireRewind
            render={({ data }) => (
                <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6 sm:py-8">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                        <PageTitle title="Stories">
                            Key moments, coding rhythm, and data sources for {data.year}.
                        </PageTitle>
                        <div data-tour="stories-tabs">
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
                    </div>

                    {tab === "chapters" ? <StoryView data={data} /> : null}
                    {tab === "fingerprint" ? <FingerprintPanel data={data} /> : null}
                    {tab === "coverage" ? <CoveragePanel data={data} /> : null}
                </main>
            )}
        />
    );
}
