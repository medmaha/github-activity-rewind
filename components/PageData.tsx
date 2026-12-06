// components/PageData.tsx
"use client";

import { useState } from "react";
import { useRewindStore } from "@/store/rewind-store";
import {
    AchievementsWidget,
    ActivityWidget,
    LanguagesWidget,
    ProfileAndStatsBar,
    ReposWidget,
} from "./rewind/StatsWidgets";
import { Panel, StudioTabs } from "./rewind/primitives";
import { YearComparison } from "./rewind/YearComparison";
import { ContributionHeatmap } from "./rewind/ContributionHeatmap";

type RewindTab = "trends" | "repos" | "compare";

export default function PageData() {
    const data = useRewindStore((state) => state.data);
    const [tab, setTab] = useState<RewindTab>("trends");

    if (!data) return null;

    const tabs: { id: RewindTab; label: string }[] = [
        { id: "trends", label: "Languages & Monthly" },
        { id: "compare", label: "Year over Year" },
        { id: "repos", label: "Repos & Milestones" },
    ];

    return (
        <div className="space-y-3">
            <ProfileAndStatsBar data={data} />
            <ContributionHeatmap data={data} />

            <Panel data-tour="rewind-tabs" className="space-y-4">
                <div data-tour="rewind-tabs-options">
                    <StudioTabs tabs={tabs} value={tab} onChange={setTab} />
                </div>

                <div className="bg-background rounded-xl">
                    {tab === "trends" ? (
                        <div className="grid md:divide-x md:grid-cols-2">
                            <div className="md:pr-3 md:pl-1.5">
                                <LanguagesWidget data={data} />
                            </div>
                            <div className="md:pl-3">
                                <ActivityWidget data={data} />
                            </div>
                        </div>
                    ) : null}

                    {tab === "compare" ? <YearComparison data={data} embedded /> : null}

                    {tab === "repos" ? (
                        <div className="grid max-md:divide-y md:divide-x md:grid-cols-2">
                            <div className="md:pr-3 md:pl-1.5">
                                <ReposWidget data={data} />
                            </div>
                            <div className="bg-elevated w-full h-4 block md:hidden" />
                            <div className="md:pl-3">
                                <AchievementsWidget data={data} />
                            </div>
                        </div>
                    ) : null}
                </div>
            </Panel>
        </div>
    );
}
